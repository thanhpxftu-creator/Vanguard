// Seed: danh mục cổ phiếu (33 mã), nền cơ bản, định nghĩa chỉ số và hồ sơ Client C001 từ Excel Tracking của mockup.
// Giá cổ phiếu và điểm chỉ số KHÔNG seed: do fetcher crawl thật (xem fetcher/fetch_stocks.py).
// Mặc định chỉ thêm phần còn thiếu. Dùng --reset để xoá client/SMA rồi seed lại (giữ cổ phiếu, giá, chỉ số và tài khoản).
import stocksJson from "../db/seed-data/stocks.json";
import indicesJson from "../db/seed-data/indices.json";
import historyJson from "../db/seed-data/c001-history.json";
import { migrate } from "../src/lib/migrate";
import { pool, query } from "../src/lib/db";

type Raw = Record<string, unknown>;

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);
const bool = (v: unknown) => String(v ?? "").toLowerCase() === "x";

async function tableCount(table: string): Promise<number> {
  const rows = await query<{ n: number }>(`select count(*)::int as n from app.${table}`);
  return rows[0].n;
}

async function resetBusinessData() {
  await query("truncate app.clients cascade"); // không đụng tới app.stocks để giữ giá đã crawl
}

// ---------- Cổ phiếu ----------
async function seedStocks(stocks: Raw[]) {
  const existing = await query<{ source: string }>("select coalesce(seed_symbol,symbol) as source from app.stocks");
  const seeded = new Set(existing.map(s => s.source));
  for (const s of stocks) {
    const symbol = String(s.Stock);
    if (seeded.has(symbol)) continue;
    await query(
      `insert into app.stocks (symbol, company_name, industry, sort_order, pm_25_10, strategy_1, strategy_2, strategy_3,
         categorize, materialization, target_price, expected_dps_2026f, pe_5y_median, pe_5y_stdev, pb_5y_median,
         pb_5y_stdev, ev_ebitda_5y_median, investment_thesis, risk_assessment, other_notes, seed_symbol)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$1)
       on conflict (symbol) do nothing`,
      [
        symbol,
        str(s["Company name"]) ?? symbol,
        str(s.Industry),
        num(s["No."]) ?? 0,
        bool(s["PM 25.10"]),
        bool(s["Strategy 1"]),
        bool(s["Strategy 2"]),
        bool(s["Strategy 3"]),
        str(s.Categorize),
        str(s.Materialization),
        num(s["Target price"]),
        num(s["Expected dividend per share (2026F)"]),
        num(s["P/E (5Y Median)"]),
        num(s["P/E (5Y Stdev)"]),
        num(s["P/B (5Y Median)"]),
        num(s["P/B (5Y Stdev)"]),
        num(s["EV/EBITDA \n(5Y Median)"]),
        str(s["Investment thesis"]),
        str(s["Risk Assessment & Mitigation"]),
        str(s["Other Investment Notes"]),
      ],
    );
  }
}

// Nền cơ bản theo kỳ, lấy đúng các trường mockup
async function seedFundamentals(stocks: Raw[]) {
  const mapping = await query<{ symbol: string; source: string }>("select symbol,coalesce(seed_symbol,symbol) as source from app.stocks");
  const symbols = new Map(mapping.map(s => [s.source,s.symbol]));
  const periods = ["2023A", "2024A", "2025A", "TTM", "2026F", "2027F", "1H2026"];
  for (const s of stocks) {
    const symbol = symbols.get(String(s.Stock));
    if (!symbol) continue;
    for (const p of periods) {
      const npatKey = p === "2026F" ? "NPAT (2026A)" : p === "2027F" ? "NPAT (2027A)" : `NPAT (${p})`;
      const isForecast = p === "2026F" || p === "2027F";
      const row = {
        revenue: num(s[`Revenue (${p})`]),
        npat: num(s[npatKey]),
        eps: num(s[`EPS (${p})`]),
        dps: num(s[`DPS (${p})`]),
        roa: num(s[`ROA (${p})`]),
        roe: num(s[`ROE (${p})`]),
        totalAssets: p === "1H2026" ? num(s["Total assets (1H2026)"]) : null,
        totalEquity: p === "1H2026" ? num(s["Total Equity (1H2026)"]) : null,
      };
      if (!Object.values(row).some((v) => v !== null)) continue;
      await query(
        `insert into app.stock_fundamentals (symbol, period, is_forecast, revenue, npat, eps, dps, roa, roe, total_assets, total_equity)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (symbol, period) do nothing`,
        [symbol, p, isForecast, row.revenue, row.npat, row.eps, row.dps, row.roa, row.roe, row.totalAssets, row.totalEquity],
      );
    }
  }
}

async function seedIndices() {
  let order = 0;
  for (const [code, meta] of Object.entries(indicesJson as Record<string, { vi: string; en: string }>)) {
    order += 1;
    await query(
      `insert into app.indices (code, name_vi, name_en, note_vi, note_en, sort_order) values ($1,$2,$3,$4,$5,$6)
       on conflict (code) do nothing`,
      [code, meta.vi, meta.en, "Nguồn: VNDirect / SSI", "Source: VNDirect / SSI", order],
    );
  }
}

// ---------- Client C001 từ Excel Tracking ----------
// 12 mốc cuối tháng 09/2025 - 08/2026: AUM, Cash, Margin, NAV, return tháng và giá trị nắm giữ theo mã.
// Excel không có số lượng cổ phiếu nên quantity, price để null. Dòng vốn lấy từ sheet dòng tiền của mockup.
async function seedClientC001() {
  const { client, sma, months, flows } = historyJson;
  const mapping = await query<{ symbol: string; source: string }>("select symbol,coalesce(seed_symbol,symbol) as source from app.stocks");
  const symbols = new Map(mapping.map(s => [s.source,s.symbol]));
  const mapped = (symbol: string) => symbols.get(symbol) ?? symbol;
  await query(
    `insert into app.clients (id, name, broker, account_no, account_type, joined, currency, benchmark)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [client.id, client.name, client.broker, client.accountNo, client.accountType, client.joined, client.currency, client.benchmark],
  );
  const tickers = [...new Set(months.flatMap((m) => m.positions.map((p) => mapped(p.symbol))))];
  await query(
    `insert into app.smas (id, client_id, name, strategy, margin_allowed, tickers) values ($1,$2,$3,$4,$5,$6)`,
    [sma.id, client.id, sma.name, sma.strategy, sma.marginAllowed, tickers],
  );
  let previousNav = 0;
  for (const m of months) {
    await query(
      `insert into app.sma_periods (sma_id, as_of, source, cash, margin, beginning_nav, aum, nav, ret)
       values ($1,$2,'excel_tracking',$3,$4,$5,$6,$7,$8)`,
      [sma.id, m.asOf, m.cash, m.margin, previousNav, m.aum, m.nav, m.ret],
    );
    previousNav = m.nav;
    for (const p of m.positions) {
      await query(`insert into app.period_positions (sma_id, as_of, symbol, market_value) values ($1,$2,$3,$4)`, [sma.id, m.asOf, mapped(p.symbol), p.marketValue]);
    }
    for (const f of flows.filter((x) => x.date.slice(0, 7) === m.asOf.slice(0, 7))) {
      await query(
        `insert into app.period_cash_flows (sma_id, as_of, flow_date, type, amount) values ($1,$2,$3,$4,$5)`,
        [sma.id, m.asOf, f.date, f.type, f.amount],
      );
    }
  }
  // Vị thế mở đầu mặc định cho form kỳ sau: các mã của tháng gần nhất, chưa có số lượng và giá
  const last = months[months.length - 1];
  await query("update app.smas set tickers = $2 where id = $1", [sma.id, last.positions.map((p) => mapped(p.symbol))]);
}

async function main() {
  await migrate();
  if (process.argv.includes("--reset")) {
    console.log("[seed] xoá client/SMA (giữ cổ phiếu, giá, chỉ số, tài khoản)...");
    await resetBusinessData();
  }
  const stocks = stocksJson as Raw[];
  await seedStocks(stocks);
  await seedFundamentals(stocks);
  await seedIndices();
  if ((await tableCount("clients")) === 0) {
    await seedClientC001();
    console.log("[seed] client C001 · 12 kỳ từ Excel Tracking");
  }
  console.log("[seed] xong");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
