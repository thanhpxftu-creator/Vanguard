// Tính toán thuần (không truy vấn DB) cho mô hình snapshot theo kỳ sao kê của mockup Vanguard:
// AUM/NAV, Modified Dietz, lợi suất nối chuỗi, lãi/lỗ theo kỳ và các chỉ số rủi ro theo tháng.
// Quy ước: ngày dạng "YYYY-MM-DD"; kỳ báo cáo là cuối tháng.

import { nextMonthEnd } from "./statement-input";

export const MONTHS_PER_YEAR = 12;

export type FlowType = "Contribution" | "Withdrawal";
export type Flow = { date: string; type: FlowType; amount: number };

export type PositionIn = { symbol: string; quantity: number | null; price: number | null; marketValue: number };

// Một kỳ của một SMA (hoặc của nhiều SMA gộp lại)
export type Period = {
  asOf: string;
  cash: number;
  margin: number;
  beginningNav: number;
  aum: number;
  nav: number;
  ret: number | null;
  flows: Flow[];
};

export const signedAmount = (f: Flow) => (f.type === "Withdrawal" ? -f.amount : f.amount);
export const flowNet = (flows: Flow[]) => flows.reduce((a, f) => a + signedAmount(f), 0);
const dayOfMonth = (date: string) => Number(date.slice(8, 10));

// AUM = Cash + tổng giá trị thị trường cổ phiếu; NAV = AUM - Margin principal (theo Excel Tracking)
export function accountTotals(cash: number, margin: number, positions: Array<{ marketValue: number }>) {
  const equity = positions.reduce((a, p) => a + p.marketValue, 0);
  const aum = cash + equity;
  return { equity, aum, nav: aum - margin };
}

// Modified Dietz theo quy ước của mockup: trọng số mỗi dòng vốn = (số ngày còn lại / số ngày của kỳ),
// kỳ tính từ đầu tháng đến ngày báo cáo. Trả null khi mẫu số bằng 0.
export function modifiedDietz(beginningNav: number, endingNav: number, flows: Flow[], asOf: string): number | null {
  const days = dayOfMonth(asOf);
  const net = flowNet(flows);
  const weighted = flows.reduce((a, f) => a + signedAmount(f) * Math.max(0, (days - dayOfMonth(f.date)) / days), 0);
  const denominator = beginningNav + weighted;
  return denominator > 0 ? (endingNav - beginningNav - net) / denominator : null;
}

// Lãi/lỗ của một kỳ: thay đổi NAV trừ dòng vốn ròng
export const periodPnl = (p: Period) => p.nav - p.beginningNav - flowNet(p.flows);

// ---------- Cửa sổ lợi suất ----------

export type WindowKey = "1M" | "3M" | "6M" | "YTD" | "SI";
export const WINDOWS: WindowKey[] = ["1M", "3M", "6M", "YTD", "SI"];

export function compound(returns: Array<number | null>): number | null {
  const valid = returns.filter((r): r is number => r !== null);
  return valid.length ? valid.reduce((acc, r) => acc * (1 + r), 1) - 1 : null;
}

// Các kỳ thuộc cửa sổ: 1M/3M/6M = n kỳ cuối (thiếu kỳ thì không có), YTD = các kỳ trong năm của kỳ cuối, SI = tất cả
export function windowPeriods(series: Period[], key: WindowKey): Period[] | null {
  if (series.length === 0) return null;
  const consecutive = (items: Period[]) => items.every((p, i) => i === 0 || nextMonthEnd(items[i - 1].asOf) === p.asOf);
  if (key === "SI") return consecutive(series) ? series : null;
  if (key === "YTD") {
    const year = series[series.length - 1].asOf.slice(0, 4);
    const slice = series.filter((p) => p.asOf.startsWith(year));
    return consecutive(slice) ? slice : null;
  }
  const n = key === "1M" ? 1 : key === "3M" ? 3 : 6;
  if (series.length < n) return null;
  const slice = series.slice(-n);
  // 3M/6M cần đủ lợi suất từng kỳ; kỳ đầu của Excel (ret null) không đủ dữ liệu
  return consecutive(slice) && slice.every((p) => p.ret !== null) ? slice : null;
}

export function windowStats(series: Period[], key: WindowKey): { ret: number | null; pl: number | null } {
  const ps = windowPeriods(series, key);
  if (!ps || ps.length === 0) return { ret: null, pl: null };
  return {
    ret: ps.some(p => p.ret === null && p !== series[0]) ? null : compound(ps.map((p) => p.ret)),
    pl: ps[ps.length - 1].nav - ps[0].beginningNav - ps.reduce((a, p) => a + flowNet(p.flows), 0),
  };
}

// ---------- Chuỗi gốc 100 và rủi ro theo tháng ----------

// Chỉ số lợi suất gốc 100 tại kỳ đầu; kỳ có ret null giữ nguyên chỉ số
export function indexSeries(series: Period[]): number[] {
  let idx = 100;
  return series.map((p, i) => {
    if (i > 0 && p.ret !== null) idx *= 1 + p.ret;
    return idx;
  });
}

export function maxDrawdown(index: number[]): number | null {
  if (index.length < 2) return null;
  let peak = index[0];
  let worst = 0;
  for (const v of index) {
    peak = Math.max(peak, v);
    worst = Math.min(worst, v / peak - 1);
  }
  return worst;
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function stdev(xs: number[]): number {
  if (xs.length < 2 || xs.every(x => x === xs[0])) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

// Giá trị chỉ số tại ngày d: giá trị của phiên gần nhất không muộn hơn d
export function valueOnOrBefore(sortedDates: string[], values: Map<string, number>, d: string): number | null {
  let lo = 0;
  let hi = sortedDates.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sortedDates[mid] <= d) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found < 0 ? null : (values.get(sortedDates[found]) as number);
}

// Lợi suất benchmark theo từng kỳ: giá trị cuối kỳ / giá trị cuối kỳ trước. Kỳ đầu và kỳ thiếu dữ liệu là null.
export function benchmarkReturns(asOfs: string[], values: Map<string, number>): Array<number | null> {
  const dates = [...values.keys()].sort();
  const first = dates[0];
  return asOfs.map((asOf, i) => {
    if (i === 0 || !first || nextMonthEnd(asOfs[i - 1]) !== asOf) return null;
    // chưa có dữ liệu chỉ số tại kỳ trước thì không tự điền
    if (asOfs[i - 1] < first) return null;
    const prev = valueOnOrBefore(dates, values, asOfs[i - 1]);
    const cur = valueOnOrBefore(dates, values, asOf);
    return prev && cur ? cur / prev - 1 : null;
  });
}

export function benchmarkIndex(asOfs: string[], values: Map<string, number>): Array<number | null> {
  const dates = [...values.keys()].sort();
  const base = asOfs.length && dates.length && asOfs[0] >= dates[0] ? valueOnOrBefore(dates, values, asOfs[0]) : null;
  return asOfs.map((d) => {
    const v = base ? valueOnOrBefore(dates, values, d) : null;
    return v && base ? (v / base) * 100 : null;
  });
}

// Historical monthly downside threshold, using linear interpolation (PERCENTILE.INC).
export function monthlyVar95(returns: number[]): number | null {
  const sorted = returns.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length < 3) return null;
  const position = (sorted.length - 1) * 0.05;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return Math.min(0, sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower));
}

// Constant effective annual Rf is converted to the matching monthly horizon.
export function sharpeFromMonthlyStats(meanReturn: number | null, annualVolatility: number | null, annualRf: number): number | null {
  if (meanReturn === null || annualVolatility === null || !Number.isFinite(meanReturn) || !Number.isFinite(annualVolatility) || annualVolatility <= 1e-12 || !Number.isFinite(annualRf) || annualRf <= -1) return null;
  const monthlyRf = Math.pow(1 + annualRf, 1 / MONTHS_PER_YEAR) - 1;
  const result = MONTHS_PER_YEAR * (meanReturn - monthlyRf) / annualVolatility;
  return Number.isFinite(result) ? result : null;
}

function drawdownPeriod(series: Period[]) {
  if (series.length < 2 || series.some((p, i) => i > 0 && (p.ret === null || nextMonthEnd(series[i - 1].asOf) !== p.asOf))) {
    return { value: null, peak: null, trough: null };
  }
  const levels = indexSeries(series);
  let peak = 0, peakIndex = 0, troughIndex = 0, worst = 0;
  levels.forEach((value, i) => {
    if (value > levels[peak]) peak = i;
    const dd = value / levels[peak] - 1;
    if (dd < worst) { worst = dd; peakIndex = peak; troughIndex = i; }
  });
  return { value: worst, peak: worst < 0 ? series[peakIndex].asOf : null, trough: worst < 0 ? series[troughIndex].asOf : null };
}

export type RiskMetrics = {
  monthlyVar95: number | null;
  sharpe: number | null;
  riskFreeAnnual: number;
  meanMonthlyReturn: number | null;
  drawdownPeak: string | null;
  drawdownTrough: string | null;
  benchmarkObservations: number;
  maxDrawdown: number | null;
  volatility: number | null; // độ lệch chuẩn lợi suất tháng, quy năm
  beta: number | null;
  trackingError: number | null;
  observations: number;
};

// Rủi ro từ lợi suất tháng. Rf 4,5%/năm là giả định mặc định từ mock, không phải lãi suất thị trường.
export function monthlyRisk(series: Period[], benchRets: Array<number | null>, riskFreeAnnual = 0.045): RiskMetrics {
  const rets = series.map((p) => p.ret);
  const own = rets.filter((r): r is number => r !== null && Number.isFinite(r));
  const pairs: Array<[number, number]> = [];
  rets.forEach((r, i) => {
    const b = benchRets[i];
    if (r !== null && b !== null && b !== undefined) pairs.push([r, b]);
  });

  let beta: number | null = null;
  let trackingError: number | null = null;
  if (pairs.length >= 3) {
    const rp = pairs.map((x) => x[0]);
    const rb = pairs.map((x) => x[1]);
    const mp = mean(rp);
    const mb = mean(rb);
    let cov = 0;
    let varB = 0;
    for (let i = 0; i < pairs.length; i++) {
      cov += (rp[i] - mp) * (rb[i] - mb);
      varB += (rb[i] - mb) ** 2;
    }
    beta = varB > 0 && rb.some(r => r !== rb[0]) ? cov / varB : null;
    trackingError = stdev(pairs.map(([a, b]) => a - b)) * Math.sqrt(MONTHS_PER_YEAR);
  }
  const volatility = own.length >= 3 ? stdev(own) * Math.sqrt(MONTHS_PER_YEAR) : null;
  const meanMonthlyReturn = own.length >= 3 ? mean(own) : null;
  const drawdown = drawdownPeriod(series);
  return {
    monthlyVar95: monthlyVar95(own),
    sharpe: sharpeFromMonthlyStats(meanMonthlyReturn, volatility, riskFreeAnnual),
    riskFreeAnnual, meanMonthlyReturn,
    drawdownPeak: drawdown.peak, drawdownTrough: drawdown.trough,
    benchmarkObservations: pairs.length,
    maxDrawdown: drawdown.value,
    volatility,
    beta,
    trackingError,
    observations: own.length,
  };
}

// ---------- Gộp nhiều SMA của một client ----------

// Gộp theo kỳ: cộng NAV, margin, AUM, NAV đầu kỳ và dòng vốn; lợi suất tính lại bằng Modified Dietz.
// SMA thiếu một kỳ giữa chừng giữ nguyên số của kỳ gần nhất trước đó, không có dòng vốn mới.
// Kỳ mà mọi SMA đều chưa có lợi suất thì giữ null, không tự tính lại.
export function consolidate(seriesList: Period[][]): Period[] {
  const nonEmpty = seriesList.filter((s) => s.length > 0);
  if (nonEmpty.length === 1) return nonEmpty[0];
  const asOfs = [...new Set(nonEmpty.flatMap((s) => s.map((p) => p.asOf)))].sort();
  return asOfs.map((asOf) => {
    let cash = 0;
    let margin = 0;
    let aum = 0;
    let nav = 0;
    let beginningNav = 0;
    let unknownReturn = true; // mọi kỳ thành viên đều chưa có lợi suất (vd. kỳ đầu của Excel)
    const flows: Flow[] = [];
    for (const s of nonEmpty) {
      const exact = s.find((p) => p.asOf === asOf);
      const carry = exact ?? [...s].reverse().find((p) => p.asOf < asOf);
      if (!carry) continue; // SMA chưa bắt đầu
      cash += carry.cash;
      margin += carry.margin;
      aum += carry.aum;
      nav += carry.nav;
      if (exact) {
        beginningNav += exact.beginningNav;
        flows.push(...exact.flows);
        if (exact.ret !== null) unknownReturn = false;
      } else {
        beginningNav += carry.nav;
      }
    }
    return { asOf, cash, margin, aum, nav, beginningNav, flows, ret: unknownReturn ? null : modifiedDietz(beginningNav, nav, flows, asOf) };
  });
}
