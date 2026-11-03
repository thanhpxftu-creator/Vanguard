// Kiểm chứng engine bằng số liệu thật của mockup Vanguard: Excel Tracking của C001 (09/2025 - 08/2026).
// Các số kỳ vọng lấy từ màn Danh mục / SMA của mockup.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  accountTotals,
  benchmarkIndex,
  benchmarkReturns,
  consolidate,
  flowNet,
  indexSeries,
  modifiedDietz,
  monthlyRisk,
  windowStats,
  type Flow,
  type Period,
} from "./engine";

type Seed = {
  months: Array<{ asOf: string; cash: number; margin: number; aum: number; nav: number; ret: number | null; positions: Array<{ marketValue: number }> }>;
  flows: Flow[];
};
const seed: Seed = JSON.parse(readFileSync(path.join(process.cwd(), "db/seed-data/c001-history.json"), "utf8"));

function buildSeries(): Period[] {
  return seed.months.map((m, i) => ({
    asOf: m.asOf,
    cash: m.cash,
    margin: m.margin,
    aum: m.aum,
    nav: m.nav,
    beginningNav: i === 0 ? 0 : seed.months[i - 1].nav,
    ret: m.ret,
    flows: seed.flows.filter((f) => f.date.slice(0, 7) === m.asOf.slice(0, 7)),
  }));
}
const near = (actual: number | null, expected: number, tol: number) => {
  assert.ok(actual !== null && Math.abs(actual - expected) <= tol, `${actual} ≉ ${expected}`);
};

test("AUM và NAV theo công thức Excel Tracking", () => {
  for (const m of seed.months) {
    const t = accountTotals(m.cash, m.margin, m.positions);
    near(t.aum, m.aum, 1);
    near(t.nav, m.nav, 1);
  }
});

test("Modified Dietz tính lại khớp lợi suất tháng của Excel", () => {
  for (const p of buildSeries().slice(1)) {
    near(modifiedDietz(p.beginningNav, p.nav, p.flows, p.asOf), p.ret as number, 1e-9);
  }
});

test("Lợi suất và lãi/lỗ theo cửa sổ khớp mockup", () => {
  const s = buildSeries();
  const expected = { "1M": [0.0738, 0.52], "3M": [-0.084, -0.69], "6M": [-0.3423, -3.94], YTD: [-0.2596, -2.68], SI: [-0.2265, -2.42] } as const;
  for (const [key, [ret, pl]] of Object.entries(expected)) {
    const w = windowStats(s, key as keyof typeof expected);
    near(w.ret, ret, 5e-5);
    near(w.pl === null ? null : w.pl / 1e9, pl, 5e-3);
  }
});

test("Mức sụt giảm tối đa khớp mockup", () => {
  near(monthlyRisk(buildSeries(), []).maxDrawdown, -0.3876, 5e-5);
});

test("Beta, độ biến động và Tracking Error theo tháng khớp mockup", () => {
  // Lợi suất VNINDEX theo tháng suy ra từ chuỗi luỹ kế REAL_BENCH của mockup
  const cum = [0, -0.018743604, 0.011981065, 0.067936588, 0.094597749, 0.125292495, 0.002106561, 0.109595026, 0.115214516, 0.113131893, 0.038785855, 0.096440989];
  const bench = cum.map((c, i) => (i === 0 ? null : (1 + c) / (1 + cum[i - 1]) - 1));
  const r = monthlyRisk(buildSeries(), bench);
  near(r.beta, 1.3, 0.005);
  near(r.volatility, 0.3716, 5e-4);
  near(r.trackingError, 0.2632, 5e-4);
});

test("Chuỗi gốc 100 của benchmark và lợi suất theo kỳ", () => {
  const values = new Map([
    ["2026-06-30", 100],
    ["2026-07-15", 105],
    ["2026-07-31", 110],
    ["2026-08-31", 99],
  ]);
  const asOfs = ["2026-06-30", "2026-07-31", "2026-08-31"];
  const rets = benchmarkReturns(asOfs, values);
  assert.equal(rets[0], null);
  near(rets[1], 0.1, 1e-12);
  near(rets[2], -0.1, 1e-12);
  const idx = benchmarkIndex(asOfs, values);
  [100, 110, 99].forEach((v, i) => near(idx[i], v, 1e-9));
});

test("Benchmark chưa có dữ liệu tại kỳ trước thì không tự điền", () => {
  const values = new Map([["2026-08-20", 100], ["2026-08-31", 110]]);
  assert.deepEqual(benchmarkReturns(["2026-07-31", "2026-08-31"], values), [null, null]);
});

test("Kỳ đầu không đủ dữ liệu cho cửa sổ 3M/6M", () => {
  const s = buildSeries().slice(0, 3); // 09, 10, 11/2025: chỉ có 2 lợi suất
  assert.equal(windowStats(s, "3M").ret, null);
  assert.ok(windowStats(s, "SI").ret !== null);
});

test("Gộp hai SMA: cộng số dư và tính lại Modified Dietz", () => {
  const a: Period = { asOf: "2026-01-31", cash: 0, margin: 0, aum: 110, nav: 110, beginningNav: 100, flows: [], ret: 0.1 };
  const b: Period = { asOf: "2026-01-31", cash: 0, margin: 10, aum: 60, nav: 50, beginningNav: 40, flows: [{ date: "2026-01-16", type: "Contribution", amount: 5 }], ret: null };
  const [c] = consolidate([[a], [b]]);
  assert.equal(c.nav, 160);
  assert.equal(c.beginningNav, 140);
  assert.equal(flowNet(c.flows), 5);
  const w = (31 - 16) / 31;
  near(c.ret, (160 - 140 - 5) / (140 + 5 * w), 1e-12);
});

test("Gộp SMA giữ null khi mọi SMA đều chưa có lợi suất ở kỳ đó", () => {
  const first: Period = { asOf: "2025-09-30", cash: 0, margin: 0, aum: 100, nav: 100, beginningNav: 0, flows: [{ date: "2025-09-17", type: "Contribution", amount: 100 }], ret: null };
  const other: Period = { asOf: "2025-09-30", cash: 0, margin: 0, aum: 50, nav: 50, beginningNav: 0, flows: [{ date: "2025-09-20", type: "Contribution", amount: 50 }], ret: null };
  assert.equal(consolidate([[first], [other]])[0].ret, null);
});

test("indexSeries bắt đầu ở 100 và nối chuỗi", () => {
  const s = buildSeries();
  const idx = indexSeries(s);
  assert.equal(idx[0], 100);
  near(idx[idx.length - 1] / 100 - 1, -0.2265, 5e-5);
});
