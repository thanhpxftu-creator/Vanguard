import { query, withTx } from "./db";
import { DomainError } from "./errors";
import { FORECAST_FIELDS, validateStockMetadata } from "./stock-metadata";

// Một dòng cổ phiếu, khoá là tên trường của mockup để bảng và từ điển dùng chung
export type StockRecord = Record<string, string | number | boolean | null>;

type StockRow = {
  symbol: string;
  company_name: string;
  industry: string | null;
  sort_order: number;
  pm_25_10: boolean;
  strategy_1: boolean;
  strategy_2: boolean;
  strategy_3: boolean;
  categorize: string | null;
  materialization: string | null;
  target_price: number | null;
  expected_dps_2026f: number | null;
  pe_5y_median: number | null;
  pe_5y_stdev: number | null;
  pb_5y_median: number | null;
  pb_5y_stdev: number | null;
  ev_ebitda_5y_median: number | null;
  investment_thesis: string | null;
  risk_assessment: string | null;
  other_notes: string | null;
  close: number | null;
  avg_volume_3m: number | null;
  avg_trading_value_3m: number | null;
  trade_date: string | null;
};

type FundRow = {
  symbol: string;
  period: string;
  revenue: number | null;
  npat: number | null;
  eps: number | null;
  dps: number | null;
  roa: number | null;
  roe: number | null;
  total_assets: number | null;
  total_equity: number | null;
};

const CAGR_BASE = "2023A";
const CAGR_END = "2026F";
const CAGR_YEARS = 3;

function cagr(from: number | null, to: number | null): number | null {
  if (from === null || to === null || from <= 0 || to <= 0) return null;
  return Math.pow(to / from, 1 / CAGR_YEARS) - 1;
}

// Giá theo ngày mới nhất + nền cơ bản theo kỳ, ghép thành một bản ghi cổ phiếu
export async function listStocks(): Promise<StockRecord[]> {
  const stocks = await query<StockRow>(
    `select s.*, d.close, d.avg_volume_3m, d.avg_trading_value_3m, d.trade_date
       from app.stocks s
       left join lateral (
         select * from app.stock_daily x where x.symbol = s.symbol order by x.trade_date desc limit 1
       ) d on true
      order by s.sort_order, s.symbol`,
  );
  const funds = await query<FundRow>(`select * from app.stock_fundamentals`);
  const fundBy = new Map<string, Map<string, FundRow>>();
  for (const f of funds) {
    const m = fundBy.get(f.symbol) ?? new Map<string, FundRow>();
    m.set(f.period, f);
    fundBy.set(f.symbol, m);
  }
  return stocks.map((s) => toRecord(s, fundBy.get(s.symbol) ?? new Map()));
}

export async function getStock(symbol: string): Promise<StockRecord | null> {
  return (await listStocks()).find((s) => s.Stock === symbol) ?? null;
}

// Lịch sử giá đóng cửa và khối lượng để vẽ biểu đồ ngăn kéo cổ phiếu
export async function getStockHistory(symbol: string) {
  return query<{ trade_date: string; close: number; volume: number | null }>(
    `select trade_date, close, volume from app.stock_daily
      where symbol = $1 order by trade_date`,
    [symbol],
  );
}

function toRecord(s: StockRow, fund: Map<string, FundRow>): StockRecord {
  const price = s.close;
  const target = s.target_price;
  const dps26 = s.expected_dps_2026f;
  const expPrice = price && target ? target / price - 1 : null;
  const yieldPct = price && dps26 !== null ? dps26 / price : null;
  const total = expPrice !== null && yieldPct !== null ? expPrice + yieldPct : null;

  const f = (p: string) => fund.get(p);
  const rec: StockRecord = {
    "No.": s.sort_order,
    Stock: s.symbol,
    "Company name": s.company_name,
    Industry: s.industry,
    "PM 25.10": s.pm_25_10,
    "Strategy 1": s.strategy_1,
    "Strategy 2": s.strategy_2,
    "Strategy 3": s.strategy_3,
    Categorize: s.categorize,
    Materialization: s.materialization,
    "Average daily trading volume (3M)": s.avg_volume_3m,
    "Average daily trading value (3M)": s.avg_trading_value_3m,
    "Current price": price,
    "Target price": target,
    "Expected dividend per share (2026F)": dps26,
    "Expected return from price appreciation": expPrice,
    "Expected dividend yield": yieldPct,
    "Total expected return": total,
    __MOS__: expPrice,
    "Investment thesis": s.investment_thesis,
    "Risk Assessment & Mitigation": s.risk_assessment,
    "Other Investment Notes": s.other_notes,
    "P/E (5Y Median)": s.pe_5y_median,
    "P/E (5Y Stdev)": s.pe_5y_stdev,
    "P/B (5Y Median)": s.pb_5y_median,
    "P/B (5Y Stdev)": s.pb_5y_stdev,
    "EV/EBITDA \n(5Y Median)": s.ev_ebitda_5y_median,
  };

  // Ánh xạ đúng tên trường mockup. NPAT (2026A)/(2027A) lưu vào kỳ 2026F/2027F của bảng
  const series = (field: "dps" | "revenue" | "eps" | "roa" | "roe", periods: string[], prefix: string) => {
    for (const p of periods) rec[`${prefix} (${p})`] = f(p)?.[field] ?? null;
  };
  series("dps", ["2023A", "2024A", "2025A", "2026F", "2027F"], "DPS");
  series("revenue", ["2023A", "2024A", "2025A", "2026F", "2027F"], "Revenue");
  series("eps", ["2023A", "2024A", "2025A", "2026F", "2027F"], "EPS");
  series("roa", ["2023A", "2024A", "2025A", "2026F", "2027F"], "ROA");
  series("roe", ["2023A", "2024A", "2025A", "2026F", "2027F"], "ROE");
  rec["NPAT (2023A)"] = f("2023A")?.npat ?? null;
  rec["NPAT (2024A)"] = f("2024A")?.npat ?? null;
  rec["NPAT (2025A)"] = f("2025A")?.npat ?? null;
  rec["NPAT (2026A)"] = f("2026F")?.npat ?? null;
  rec["NPAT (2027A)"] = f("2027F")?.npat ?? null;
  rec["Total assets (1H2026)"] = f("1H2026")?.total_assets ?? null;
  rec["Total Equity (1H2026)"] = f("1H2026")?.total_equity ?? null;

  const base = f(CAGR_BASE);
  const end = f(CAGR_END);
  rec["Revenue (3Y CAGR)"] = cagr(base?.revenue ?? null, end?.revenue ?? null);
  rec["NPAT (3Y CAGR)"] = cagr(base?.npat ?? null, end?.npat ?? null);
  rec["EPS (3Y CAGR)"] = cagr(base?.eps ?? null, end?.eps ?? null);
  rec["_trade_date"] = s.trade_date;
  return rec;
}

// Lưu phân loại và Forecast trong cùng giao dịch; không sửa dữ liệu lịch sử.
export async function updateStockMetadata(originalSymbol: string, input: unknown): Promise<string> {
  const clean = validateStockMetadata(input);
  try {
    return await withTx(async (db) => {
      const existing = await db.query("select symbol from app.stocks where symbol = $1 for update", [originalSymbol]);
      if (!existing.rowCount) throw new DomainError("Không tìm thấy mã cổ phiếu", 404);
      await db.query(
        `update app.stocks set symbol=$2, sort_order=$3, industry=$4, pm_25_10=$5,
          strategy_1=$6, strategy_2=$7, strategy_3=$8, categorize=$9, materialization=$10, updated_at=now()
          where symbol=$1`,
        [originalSymbol, clean.symbol, clean.sortOrder, clean.industry, clean.pm2510,
          clean.strategy1, clean.strategy2, clean.strategy3, clean.categorize, clean.materialization],
      );
      for (const field of FORECAST_FIELDS) {
        if (!clean.forecasts || !Object.hasOwn(clean.forecasts, field.key)) continue;
        const value = clean.forecasts[field.key];
        if (field.period === null) {
          await db.query(`update app.stocks set ${field.column}=$2 where symbol=$1`, [clean.symbol, value]);
        } else {
          await db.query(`insert into app.stock_fundamentals (symbol, period, is_forecast, ${field.column})
            values ($1,$2,true,$3) on conflict (symbol,period) do update
            set ${field.column}=excluded.${field.column}, is_forecast=true, updated_at=now()`,
            [clean.symbol, field.period, value]);
        }
      }
      if (originalSymbol !== clean.symbol) {
        await db.query(`update app.smas set tickers=array_replace(tickers,$1,$2),
          opening_positions=coalesce((select jsonb_agg(
            case when p->>'symbol'=$1 then jsonb_set(p,'{symbol}',to_jsonb($2::text)) else p end order by ord)
            from jsonb_array_elements(opening_positions) with ordinality as items(p,ord)), '[]'::jsonb)
          where $1=any(tickers) or exists(select 1 from jsonb_array_elements(opening_positions) p where p->>'symbol'=$1)`,
          [originalSymbol, clean.symbol]);
      }
      return clean.symbol;
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") throw new DomainError("Mã cổ phiếu này đã tồn tại", 409);
    throw error;
  }
}
