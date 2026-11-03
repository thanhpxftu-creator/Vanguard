# Dashboard cổ phiếu Việt Nam

- `fetcher/`: job Python crawl giá OHLC + khối lượng theo ngày của mọi mã trong `app.stocks` (33 mã) và điểm đóng cửa VNINDEX/VN30/VN100 (song song, nguồn VNDirect, dự phòng SSI), upsert vào `app.stock_daily` / `app.index_daily` và ghi nhật ký vào `app.crawl_runs`.
- `web/`: Next.js dashboard nội bộ: Tổng quan, Danh mục / SMA, Cơ sở dữ liệu cổ phiếu và INPUT DATA (khởi tạo Client/SMA, nhập sao kê tháng). Xem [web/README.md](web/README.md).
- `docker-compose.yml`: `db` (Postgres 16) + `fetcher` (chạy ngay khi khởi động, sau đó mỗi ngày lúc `DAILY_AT`) + `web`.

## Chạy bằng Docker

Để thử bản mới mà giữ nguyên hệ thống cũ, xem [hướng dẫn triển khai song song và rollback](docs/deployment-preview.md). File `docker-compose.preview.yml` dùng database, volume và cổng riêng.

```bash
cp .env.example .env        # đổi POSTGRES_PASSWORD
docker compose up -d --build
# Dashboard: http://localhost:3001
docker compose logs -f fetcher
```

Chạy fetcher thủ công 1 lần (giá 2 tháng gần nhất, lịch sử chỉ số ~14 tháng để tính benchmark theo tháng):

```bash
docker compose run --rm fetcher --once --days 60 --index-days 430
```

Fetcher chờ `app.stocks` có dữ liệu (web đã migrate và seed) rồi mới chạy. Job hằng ngày chạy các ngày thứ 2-6 lúc `DAILY_AT`.

## Phát triển local

```bash
docker compose up -d db
cd web && npm install --include=dev && npm run db:seed && cd ..   # tạo schema app + cổ phiếu + Client C001
pip install -r fetcher/requirements.txt && python fetcher/fetch_stocks.py --once --days 60 --index-days 430
cd web && npm run dev   # http://localhost:3000
```

Mặc định kết nối `postgresql://stocks:stocks@localhost:5433/stocks`, đổi bằng biến `DATABASE_URL`.

## Đăng nhập

Cần `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong `.env` (xem `.env.example`). Admin được tạo khi web khởi động; admin nhập dữ liệu ở tab INPUT DATA (`/input`). Tab Tài khoản (`/accounts`) cho phép cấp tài khoản Client chỉ xem đúng Client/SMA và báo cáo PDF được gán. Khi dev local, đặt các biến này trước `npm run dev`.

## Dữ liệu

- Cổ phiếu (33 mã), nền cơ bản và Client C001 (12 kỳ từ Excel Tracking của mockup) được nạp bằng `npm run db:seed` (chạy lại không ghi đè; `--reset` chỉ xoá client/SMA).
- Giá và chỉ số **không seed**: do fetcher crawl thật. Dữ liệu mô phỏng cũ đã bị xoá ở migration `002`.
- Bảng `public.stock_prices` của fetcher cũ không còn được ghi; có thể xoá thủ công khi không cần nữa.

## Database

Thiết kế đầy đủ ở [web/docs/db-design.md](web/docs/db-design.md). Giá cổ phiếu ở `app.stock_daily(symbol, trade_date, open, high, low, close, volume, trading_value, avg_volume_3m, avg_trading_value_3m, source, updated_at)`, khoá chính `(symbol, trade_date)`.
Giá tính bằng VND và đã điều chỉnh theo quyền (nguồn không có giá gốc). Mỗi lần chạy, fetcher ghi đè `DAYS` ngày gần nhất để làm mới giá điều chỉnh. `avg_*_3m` là trung bình 63 phiên và để trống khi chưa đủ 63 phiên lịch sử.

Các chỉ tiêu đã bỏ vì không có nguồn dữ liệu miễn phí ổn định: vốn hoá, số cổ phiếu lưu hành, free float, P/E, P/B, EV/EBITDA hiện tại, PEG và EPS TTM. Chi tiết ở [docs/specs/](docs/specs/).
