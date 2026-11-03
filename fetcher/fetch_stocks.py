"""Thu thập giá cổ phiếu và điểm đóng cửa chỉ số theo ngày, ghi vào schema `app` của PostgreSQL.

Nguồn chính: VNDirect dchart API. Dự phòng: SSI iBoard API. Cả hai đều trả giá đã điều chỉnh theo quyền.
Danh sách mã lấy từ bảng app.stocks, danh sách chỉ số lấy từ app.indices (web tạo khi migrate/seed).
Dữ liệu ghi vào:
  app.stock_daily  (open, high, low, close, volume, trading_value, avg_volume_3m, avg_trading_value_3m)
  app.index_daily  (value = điểm đóng cửa)
  app.crawl_runs   (nhật ký mỗi lần chạy)
Upsert theo khoá (mã, ngày) nên chạy lại nhiều lần không bị trùng.

Chạy 1 lần:      python fetch_stocks.py [--days 60] [--index-days 430] [--workers 8] [--symbols FPT,VNM]
Chạy hằng ngày:  python fetch_stocks.py --daily-at 16:00   (giờ Việt Nam, chỉ các ngày thứ 2-6; --once để ép chạy 1 lần)
Kết nối DB qua biến môi trường DATABASE_URL.
"""

import argparse
import logging
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, datetime, timedelta, timezone

import psycopg
import requests

SOURCES = {
    "vndirect": ("https://dchart-api.vndirect.com.vn/dchart/history", "D"),
    "ssi": ("https://iboard-api.ssi.com.vn/statistics/charts/history", "1D"),
}
HEADERS = {"User-Agent": "Mozilla/5.0"}
VN_TZ = timezone(timedelta(hours=7))
STOCK_SCALE = 1000  # API trả giá cổ phiếu theo nghìn VND; điểm chỉ số giữ nguyên
AVG_WINDOW = 63  # ~3 tháng giao dịch
STALE_DAYS = 4  # cuối tuần + 1 ngày nghỉ; quá ngưỡng này thì cảnh báo dữ liệu cũ

STOCK_JOB = "stock_prices"
INDEX_JOB = "index_values"

# Một thanh giá: (ngày, open, high, low, close, volume)
Bar = tuple[str, float, float, float, float, int]

UPSERT_STOCK = """
INSERT INTO app.stock_daily (symbol, trade_date, open, high, low, close, volume, trading_value, source)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
ON CONFLICT (symbol, trade_date) DO UPDATE SET
    open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low, close = EXCLUDED.close,
    volume = EXCLUDED.volume, trading_value = EXCLUDED.trading_value,
    source = EXCLUDED.source, updated_at = now()
"""

UPSERT_INDEX = """
INSERT INTO app.index_daily (index_code, trade_date, value, source)
VALUES (%s, %s, %s, %s)
ON CONFLICT (index_code, trade_date) DO UPDATE SET
    value = EXCLUDED.value, source = EXCLUDED.source, updated_at = now()
"""

# Trung bình trượt AVG_WINDOW phiên; chỉ ghi khi đủ phiên, tránh trung bình lệch từ vài phiên đầu
UPDATE_AVERAGES = f"""
WITH w AS (
    SELECT symbol, trade_date,
           count(*)           OVER win AS n,
           avg(volume)        OVER win AS avg_volume,
           avg(trading_value) OVER win AS avg_value
      FROM app.stock_daily
    WINDOW win AS (PARTITION BY symbol ORDER BY trade_date ROWS BETWEEN {AVG_WINDOW - 1} PRECEDING AND CURRENT ROW)
)
UPDATE app.stock_daily d SET
    avg_volume_3m = CASE WHEN w.n >= {AVG_WINDOW} THEN round(w.avg_volume)::bigint END,
    avg_trading_value_3m = CASE WHEN w.n >= {AVG_WINDOW} THEN round(w.avg_value) END
  FROM w
 WHERE d.symbol = w.symbol AND d.trade_date = w.trade_date AND d.trade_date >= %s
"""

log = logging.getLogger("fetch_stocks")


def fetch_bars(symbol: str, start: int, end: int, scale: float, retries: int = 3) -> tuple[str, list[Bar]]:
    """Tải 1 mã/chỉ số; thử lại nhiều lần và chuyển nguồn nếu lỗi."""
    last_err = None
    for source, (url, resolution) in SOURCES.items():
        for attempt in range(1, retries + 1):
            try:
                params = {"resolution": resolution, "symbol": symbol, "from": start, "to": end}
                resp = requests.get(url, params=params, headers=HEADERS, timeout=20)
                resp.raise_for_status()
                data = resp.json()
                if source == "ssi":
                    data = data.get("data") or {}
                if not data.get("t"):
                    raise ValueError(f"{source} không trả dữ liệu cho {symbol}")
                bars = [
                    (
                        datetime.fromtimestamp(t, VN_TZ).strftime("%Y-%m-%d"),
                        round(o * scale, 4), round(h * scale, 4), round(l * scale, 4), round(c * scale, 4), int(v),
                    )
                    for t, o, h, l, c, v in zip(data["t"], data["o"], data["h"], data["l"], data["c"], data["v"])
                ]
                good = [b for b in bars if valid(b)]
                if len(good) < len(bars):
                    log.warning("%s: bỏ %d/%d dòng không hợp lệ (nguồn %s)", symbol, len(bars) - len(good), len(bars), source)
                bars = good
                if not bars:
                    raise ValueError(f"{source}: toàn bộ dữ liệu {symbol} không hợp lệ")
                return source, bars
            except Exception as e:  # noqa: BLE001
                last_err = e
                log.warning("%s: %s lần %d lỗi: %s", symbol, source, attempt, e)
                status = getattr(getattr(e, "response", None), "status_code", None)
                if status and 400 <= status < 500 and status != 429:
                    break  # lỗi phía client, thử lại vô ích -> chuyển nguồn
                time.sleep(attempt)
    raise RuntimeError(f"Không tải được {symbol}: {last_err}")


def valid(bar: Bar) -> bool:
    _, o, h, l, c, v = bar
    return o > 0 and l > 0 and c > 0 and h >= l and h >= max(o, c) - 1e-6 and l <= min(o, c) + 1e-6 and v >= 0


def fetch_all(codes: list[str], start: int, end: int, scale: float, workers: int) -> tuple[dict[str, tuple[str, list[Bar]]], list[str]]:
    result, failed = {}, []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(fetch_bars, c, start, end, scale): c for c in codes}
        for fut in as_completed(futures):
            code = futures[fut]
            try:
                result[code] = fut.result()
            except Exception as e:  # noqa: BLE001
                log.error("%s", e)
                failed.append(code)
                continue
            source, bars = result[code]
            log.info("%-8s OK: %d phiên (nguồn %s)", code, len(bars), source)
    return result, failed


def start_run(conn: psycopg.Connection, job: str) -> int:
    with conn.cursor() as cur:
        cur.execute("INSERT INTO app.crawl_runs (job, status) VALUES (%s, 'running') RETURNING id", (job,))
        run_id = cur.fetchone()[0]
    conn.commit()
    return run_id


def finish_run(conn: psycopg.Connection, run_id: int, ok: int, failed: list[str], rows: int, detail: str = "") -> None:
    status = "failed" if ok == 0 else "partial" if failed else "ok"
    text = "; ".join(x for x in [f"lỗi: {', '.join(failed)}" if failed else "", detail] if x) or None
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE app.crawl_runs SET finished_at = now(), status = %s, rows_written = %s, symbols_ok = %s,"
            " symbols_failed = %s, detail = %s WHERE id = %s",
            (status, rows, ok, len(failed), text, run_id),
        )
    conn.commit()


def crawl_stocks(conn: psycopg.Connection, symbols: list[str], start: int, end: int, workers: int) -> bool:
    run_id = start_run(conn, STOCK_JOB)
    fetched, failed = fetch_all(symbols, start, end, STOCK_SCALE, workers)
    rows = [
        (sym, d, o, h, l, c, v, round(c * v, 2), source)
        for sym, (source, bars) in fetched.items()
        for d, o, h, l, c, v in bars
    ]
    if rows:
        with conn.cursor() as cur:
            cur.executemany(UPSERT_STOCK, rows)
            cur.execute(UPDATE_AVERAGES, (min(r[1] for r in rows),))
        conn.commit()
    finish_run(conn, run_id, len(fetched), failed, len(rows))
    return not failed


def crawl_indices(conn: psycopg.Connection, codes: list[str], start: int, end: int, workers: int) -> bool:
    run_id = start_run(conn, INDEX_JOB)
    fetched, failed = fetch_all(codes, start, end, 1, workers)
    rows = [(code, d, c, source) for code, (source, bars) in fetched.items() for d, _o, _h, _l, c, _v in bars]
    if rows:
        with conn.cursor() as cur:
            cur.executemany(UPSERT_INDEX, rows)
        conn.commit()
    finish_run(conn, run_id, len(fetched), failed, len(rows))
    return not failed


def warn_if_stale(conn: psycopg.Connection) -> None:
    with conn.cursor() as cur:
        cur.execute("SELECT max(trade_date) FROM app.stock_daily")
        latest: date | None = cur.fetchone()[0]
    if latest is None or (datetime.now(VN_TZ).date() - latest).days > STALE_DAYS:
        log.warning("Dữ liệu giá mới nhất là %s, đã cũ hơn %d ngày", latest, STALE_DAYS)


def run_once(symbols_arg: list[str], days: int, index_days: int, workers: int, database_url: str) -> bool:
    end_dt = datetime.now(VN_TZ)
    start_dt = end_dt - timedelta(days=days)
    start, end = int(start_dt.timestamp()), int(end_dt.timestamp())
    index_start = int((end_dt - timedelta(days=index_days)).timestamp())
    t0 = time.perf_counter()

    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT symbol FROM app.stocks ORDER BY sort_order")
            symbols = symbols_arg or [r[0] for r in cur.fetchall()]
            cur.execute("SELECT code FROM app.indices ORDER BY sort_order")
            indices = [r[0] for r in cur.fetchall()]
        if not symbols:
            raise RuntimeError("app.stocks trống: chạy migrate và seed của web trước")

        log.info("Tải %d mã + %d chỉ số từ %s đến %s với %d luồng", len(symbols), len(indices), start_dt.date(), end_dt.date(), workers)
        ok_stocks = crawl_stocks(conn, symbols, start, end, workers)
        ok_indices = crawl_indices(conn, indices, index_start, end, workers) if indices else True
        warn_if_stale(conn)

    log.info("Xong trong %.2fs", time.perf_counter() - t0)
    return ok_stocks and ok_indices


def wait_for_stocks(database_url: str, timeout: float = 900) -> None:
    """Chờ web migrate + seed xong (app.stocks có dữ liệu), tránh lần chạy đầu thất bại khi khởi động cùng docker compose."""
    deadline = time.monotonic() + timeout
    while True:
        try:
            with psycopg.connect(database_url) as conn, conn.cursor() as cur:
                cur.execute("SELECT count(*) FROM app.stocks")
                if cur.fetchone()[0] > 0:
                    return
        except psycopg.Error as e:
            log.info("Chờ database/app.stocks sẵn sàng: %s", str(e).splitlines()[0])
        if time.monotonic() > deadline:
            raise RuntimeError("app.stocks vẫn trống sau khi chờ: chạy migrate và seed của web trước")
        time.sleep(10)


def seconds_until_next_weekday(hhmm: str) -> float:
    hour, minute = map(int, hhmm.split(":"))
    now = datetime.now(VN_TZ)
    target = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if target <= now:
        target += timedelta(days=1)
    while target.weekday() >= 5:  # bỏ thứ 7, chủ nhật
        target += timedelta(days=1)
    return (target - now).total_seconds()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--days", type=int, default=int(os.getenv("DAYS", 60)), help="Số ngày lịch lấy về (mặc định 60 ~ 2 tháng)")
    parser.add_argument("--index-days", type=int, default=int(os.getenv("INDEX_DAYS", 0)), help="Số ngày lịch lấy về cho chỉ số; 0 = bằng --days. Dashboard cần lịch sử chỉ số theo tháng nên đặt ~430 khi backfill")
    parser.add_argument("--workers", type=int, default=int(os.getenv("WORKERS", 8)), help="Số luồng chạy song song")
    parser.add_argument("--symbols", default=os.getenv("SYMBOLS", ""), help="Danh sách mã, cách nhau bằng dấu phẩy; bỏ trống = mọi mã trong app.stocks")
    parser.add_argument("--daily-at", default=os.getenv("DAILY_AT", ""), help="Chạy lặp mỗi ngày làm việc lúc HH:MM (giờ VN); bỏ trống = chạy 1 lần")
    parser.add_argument("--once", action="store_true", help="Chạy 1 lần rồi thoát, bỏ qua --daily-at/DAILY_AT")
    parser.add_argument("--database-url", default=os.getenv("DATABASE_URL", "postgresql://stocks:stocks@localhost:5433/stocks"))
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    symbols = [s.strip().upper() for s in args.symbols.split(",") if s.strip()]
    index_days = args.index_days or args.days

    if not symbols:
        wait_for_stocks(args.database_url)

    if args.once or not args.daily_at:
        return 0 if run_once(symbols, args.days, index_days, args.workers, args.database_url) else 1

    # Chế độ hằng ngày: chạy ngay 1 lần khi khởi động, sau đó chờ đến giờ hẹn.
    while True:
        try:
            run_once(symbols, args.days, index_days, args.workers, args.database_url)
        except Exception:  # noqa: BLE001 - không để 1 lần lỗi (vd. DB chưa sẵn sàng) làm chết tiến trình
            log.exception("Lần chạy thất bại")
        wait = seconds_until_next_weekday(args.daily_at)
        log.info("Lần chạy tiếp theo sau %.1f giờ (lúc %s, ngày làm việc)", wait / 3600, args.daily_at)
        time.sleep(wait)


if __name__ == "__main__":
    raise SystemExit(main())
