// Mô hình đọc cho màn Tổng quan và Danh mục / SMA, dựng từ các kỳ sao kê đã lưu.
import { query } from "./db";
import { listClients, type ClientRecord, type SmaRecord } from "./clients";
import {
  benchmarkIndex,
  benchmarkReturns,
  compound,
  consolidate,
  indexSeries,
  monthlyRisk,
  windowPeriods,
  windowStats,
  WINDOWS,
  type Flow,
  type Period,
  type RiskMetrics,
  type WindowKey,
} from "./engine";
import { loadIndexValues } from "./market";

export type HoldingValue = { symbol: string; quantity: number | null; price: number | null; marketValue: number };
export type TradeRow = { smaId: string; asOf: string; date: string; symbol: string; side: string; quantity: number; price: number; value: number };

export type PeriodFull = Period & {
  smaId: string;
  equity: number;
  statementName: string | null;
  source: "statement" | "excel_tracking";
  positions: HoldingValue[];
  trades: TradeRow[];
};

type PeriodRow = {
  sma_id: string; as_of: string; statement_name: string | null; source: "statement" | "excel_tracking";
  cash: number; margin: number; beginning_nav: number; aum: number; nav: number; ret: number | null;
};

// Mọi kỳ của một nhóm SMA, kèm vị thế, dòng vốn và giao dịch
async function loadPeriods(smaIds: string[]): Promise<Map<string, PeriodFull[]>> {
  const out = new Map<string, PeriodFull[]>(smaIds.map((id) => [id, []]));
  if (smaIds.length === 0) return out;
  const [periods, positions, flows, trades] = await Promise.all([
    query<PeriodRow>(
      `select sma_id, as_of, statement_name, source, cash, margin, beginning_nav, aum, nav, ret
         from app.sma_periods where sma_id = any($1) order by as_of`,
      [smaIds],
    ),
    query<{ sma_id: string; as_of: string; symbol: string; quantity: number | null; price: number | null; market_value: number }>(
      `select sma_id, as_of, symbol, quantity, price, market_value from app.period_positions
        where sma_id = any($1) order by market_value desc`,
      [smaIds],
    ),
    query<{ sma_id: string; as_of: string; flow_date: string; type: Flow["type"]; amount: number }>(
      `select sma_id, as_of, flow_date, type, amount from app.period_cash_flows where sma_id = any($1) order by flow_date, id`,
      [smaIds],
    ),
    query<{ sma_id: string; as_of: string; trade_date: string; symbol: string; side: string; quantity: number; price: number; value: number }>(
      `select sma_id, as_of, trade_date, symbol, side, quantity, price, value from app.period_trades
        where sma_id = any($1) order by trade_date, id`,
      [smaIds],
    ),
  ]);
  const key = (s: string, d: string) => `${s}|${d}`;
  const by = <T extends { sma_id: string; as_of: string }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) m.set(key(r.sma_id, r.as_of), [...(m.get(key(r.sma_id, r.as_of)) ?? []), r]);
    return m;
  };
  const posBy = by(positions);
  const flowBy = by(flows);
  const tradeBy = by(trades);
  for (const p of periods) {
    const k = key(p.sma_id, p.as_of);
    const pos = (posBy.get(k) ?? []).map((x) => ({ symbol: x.symbol, quantity: x.quantity, price: x.price, marketValue: x.market_value }));
    out.get(p.sma_id)!.push({
      smaId: p.sma_id,
      asOf: p.as_of,
      cash: p.cash,
      margin: p.margin,
      beginningNav: p.beginning_nav,
      aum: p.aum,
      nav: p.nav,
      ret: p.ret,
      equity: pos.reduce((a, x) => a + x.marketValue, 0),
      statementName: p.statement_name,
      source: p.source,
      positions: pos,
      flows: (flowBy.get(k) ?? []).map((f) => ({ date: f.flow_date, type: f.type, amount: f.amount })),
      trades: (tradeBy.get(k) ?? []).map((t) => ({ smaId: t.sma_id, asOf: t.as_of, date: t.trade_date, symbol: t.symbol, side: t.side, quantity: t.quantity, price: t.price, value: t.value })),
    });
  }
  return out;
}

// Gộp các kỳ của nhiều SMA thành một chuỗi cho client, giữ thêm vị thế và giao dịch theo kỳ
export function mergePeriods(lists: PeriodFull[][]): PeriodFull[] {
  const base = consolidate(lists);
  return base.map((p) => {
    const members = lists.map((l) => l.find((x) => x.asOf === p.asOf) ?? [...l].reverse().find(x => x.asOf < p.asOf)).filter((x): x is PeriodFull => !!x);
    const positions = new Map<string, HoldingValue>();
    for (const m of members) {
      for (const h of m.positions) {
        const cur = positions.get(h.symbol);
        if (!cur) positions.set(h.symbol, { ...h });
        else {
          cur.marketValue += h.marketValue;
          cur.quantity = cur.quantity !== null && h.quantity !== null ? cur.quantity + h.quantity : null;
          cur.price = cur.quantity !== null && cur.quantity > 0 ? cur.marketValue / cur.quantity : null;
        }
      }
    }
    return {
      ...p,
      smaId: members.map((m) => m.smaId).join("+"),
      equity: members.reduce((a, m) => a + m.equity, 0),
      statementName: members.length === 1 ? members[0].statementName : null,
      source: members.some((m) => m.source === "statement") ? "statement" : "excel_tracking",
      positions: [...positions.values()].sort((a, b) => b.marketValue - a.marketValue),
      trades: members.filter(m => m.asOf === p.asOf).flatMap((m) => m.trades),
    };
  });
}

export type WindowRow = { key: WindowKey; ret: number | null; pl: number | null; benchRet: number | null };

export type HistoryRow = {
  asOf: string;
  source: string;
  aum: number;
  cash: number;
  equity: number;
  margin: number;
  nav: number;
  ret: number | null;
  positions: HoldingValue[];
};

export type ClientView = {
  client: ClientRecord;
  smas: SmaRecord[];
  scope: string; // "all" hoặc SMA ID
  benchmark: string;
  asOf: string | null;
  latest: PeriodFull | null;
  windows: WindowRow[];
  risk: RiskMetrics;
  chart: { labels: string[]; portfolio: number[]; benchmark: Array<number | null> };
  history: HistoryRow[];
  holdings: Array<HoldingValue & { weight: number; name: string; industry: string | null }>;
  trades: TradeRow[];
  flows: Array<Flow & { asOf: string; smaId: string }>;
  hasBenchmark: boolean;
};

const stockMeta = async () => {
  const rows = await query<{ symbol: string; company_name: string; industry: string | null }>(
    "select symbol, company_name, industry from app.stocks",
  );
  return new Map(rows.map((r) => [r.symbol, r]));
};

function buildView(
  client: ClientRecord,
  scope: string,
  benchmark: string,
  periodsBySma: Map<string, PeriodFull[]>,
  benchValues: Map<string, number>,
  meta: Map<string, { company_name: string; industry: string | null }>,
): ClientView {
  const smas = scope === "all" ? client.smas : client.smas.filter((s) => s.id === scope);
  const lists = smas.map((s) => periodsBySma.get(s.id) ?? []);
  const series = lists.length === 1 ? lists[0] : mergePeriods(lists);
  const asOfs = series.map((p) => p.asOf);
  const benchRets = benchmarkReturns(asOfs, benchValues);
  const benchIdx = benchmarkIndex(asOfs, benchValues);
  const latest = series[series.length - 1] ?? null;

  const windows: WindowRow[] = WINDOWS.map((key) => {
    const stats = windowStats(series, key);
    const ps = windowPeriods(series, key);
    const rets = ps ? ps.map((p) => benchRets[asOfs.indexOf(p.asOf)]) : [];
    // thiếu chỉ số ở bất kỳ kỳ nào trong cửa sổ thì không so sánh
    const benchRet = ps && rets.length > 0 && rets.every((r, i) => r !== null || asOfs.indexOf(ps[i].asOf) === 0) ? compound(rets) : null;
    return { key, ...stats, benchRet };
  });

  const total = latest?.equity ?? 0;
  const holdings = (latest?.positions ?? []).map((h) => ({
    ...h,
    weight: total > 0 ? h.marketValue / total : 0,
    name: meta.get(h.symbol)?.company_name ?? h.symbol,
    industry: meta.get(h.symbol)?.industry ?? null,
  }));

  return {
    client,
    smas,
    scope,
    benchmark,
    asOf: latest?.asOf ?? null,
    latest,
    windows,
    risk: monthlyRisk(series, benchRets),
    chart: { labels: asOfs.map((d) => `${d.slice(5, 7)}/${d.slice(0, 4)}`), portfolio: indexSeries(series), benchmark: benchIdx },
    history: series.map((p) => ({ asOf: p.asOf, source: p.source, aum: p.aum, cash: p.cash, equity: p.equity, margin: p.margin, nav: p.nav, ret: p.ret, positions: p.positions })),
    holdings,
    trades: series.flatMap((p) => p.trades),
    flows: series.flatMap((p) => p.flows.map((f) => ({ ...f, asOf: p.asOf, smaId: p.smaId }))),
    hasBenchmark: benchIdx.some((v) => v !== null),
  };
}

export async function getClientView(clientId: string, scope = "all", benchmark?: string): Promise<ClientView | null> {
  const clients = await listClients(clientId);
  const client = clients.find((c) => c.id === clientId);
  if (!client) return null;
  const effectiveScope = scope === "all" || client.smas.some((s) => s.id === scope) ? scope : "all";
  const periods = await loadPeriods(client.smas.map((s) => s.id));
  const bench = benchmark ?? client.benchmark;
  const firstAsOf = [...periods.values()].flat().map((p) => p.asOf).sort()[0] ?? "2000-01-01";
  const [values, meta] = await Promise.all([loadIndexValues(bench, firstAsOf), stockMeta()]);
  return buildView(client, effectiveScope, bench, periods, values, meta);
}

export type OverviewClient = ClientView;

export type Overview = {
  aum: number;
  nav: number;
  margin: number;
  clientCount: number;
  smaCount: number;
  clients: ClientView[];
  asOf: string | null;
};

export async function getOverview(): Promise<Overview> {
  const clients = await listClients();
  const periods = await loadPeriods(clients.flatMap((c) => c.smas.map((s) => s.id)));
  const meta = await stockMeta();
  const benchCache = new Map<string, Map<string, number>>();
  const firstAsOf = [...periods.values()].flat().map((p) => p.asOf).sort()[0] ?? "2000-01-01";
  const views: ClientView[] = [];
  for (const c of clients) {
    if (!benchCache.has(c.benchmark)) benchCache.set(c.benchmark, await loadIndexValues(c.benchmark, firstAsOf));
    views.push(buildView(c, "all", c.benchmark, periods, benchCache.get(c.benchmark)!, meta));
  }
  // Tổng quy mô lấy kỳ mới nhất của từng SMA
  let aum = 0;
  let nav = 0;
  let margin = 0;
  for (const smaPeriods of periods.values()) {
    const last = smaPeriods[smaPeriods.length - 1];
    if (!last) continue;
    aum += last.aum;
    nav += last.nav;
    margin += last.margin;
  }
  const dates = views.map((v) => v.asOf).filter((d): d is string => d !== null).sort();
  return {
    aum,
    nav,
    margin,
    clientCount: clients.length,
    smaCount: clients.reduce((a, c) => a + c.smas.length, 0),
    clients: views,
    asOf: dates[dates.length - 1] ?? null,
  };
}
