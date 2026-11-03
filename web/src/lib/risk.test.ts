import test from "node:test";
import assert from "node:assert/strict";
import { benchmarkReturns, monthlyRisk, monthlyVar95, sharpeFromMonthlyStats, type Period } from "./engine";

const near = (actual: number | null, expected: number) => assert(actual !== null && Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);
test("VaR tháng nội suy phân vị 5%, giữ dấu lỗ và không tạo lỗ giả từ mẫu toàn tăng", () => {
  near(monthlyVar95([-.2, -.1, 0, .1, .2]), -.18);
  assert.equal(monthlyVar95([.1, .2, .3]), 0);
  assert.equal(monthlyVar95([-.1, .2]), null);
  near(monthlyVar95([NaN, Infinity, -.2, -.1, 0, .1, .2]), -.18);
});
test("Sharpe quy Rf năm sang tháng bằng lãi kép, annualize đúng √12", () => {
  near(sharpeFromMonthlyStats(.01, .12, Math.pow(1.005, 12) - 1), .5);
  near(sharpeFromMonthlyStats(.01, .12, 0), 1);
  assert(sharpeFromMonthlyStats(.01, .12, .5)! < 0);
  for (const rf of [-1, -2, NaN, Infinity]) assert.equal(sharpeFromMonthlyStats(.01,.12,rf), null);
  assert.equal(sharpeFromMonthlyStats(.01,0,.045), null);
  assert.equal(sharpeFromMonthlyStats(null,.12,.045), null);
});
const p = (asOf: string, ret: number | null): Period => ({ asOf, ret, cash: 100, margin: 0, aum: 100, nav: 100, beginningNav: 100, flows: [] });
test("Risk trả đúng mốc đỉnh đáy và số cặp benchmark", () => {
  const series = [p("2026-01-31",null), p("2026-02-28",.2), p("2026-03-31",-.25), p("2026-04-30",.1)];
  const risk = monthlyRisk(series,[null,.1,-.1,null]);
  near(risk.maxDrawdown,-.25);assert.equal(risk.drawdownPeak,"2026-02-28");assert.equal(risk.drawdownTrough,"2026-03-31");
  assert.equal(risk.observations,3);assert.equal(risk.benchmarkObservations,2);assert.equal(risk.beta,null);assert.equal(risk.trackingError,null);
  assert.notEqual(risk.sharpe,null);near(risk.riskFreeAnnual,.045);assert.notEqual(risk.monthlyVar95,null);
});
test("Không trả số khi thiếu mẫu hoặc biến động bằng 0; MDD không lấp tháng thiếu", () => {
  const empty = monthlyRisk([],[]); assert.equal(empty.sharpe,null);assert.equal(empty.monthlyVar95,null);assert.equal(empty.maxDrawdown,null);
  const flat = monthlyRisk([p("2026-01-31",.1),p("2026-02-28",.1),p("2026-03-31",.1)],[]);
  assert.equal(flat.sharpe,null);assert.equal(flat.maxDrawdown,0);assert.equal(flat.drawdownPeak,null);
  const gap = monthlyRisk([p("2026-01-31",null),p("2026-03-31",-.1)],[]);
  assert.equal(gap.maxDrawdown,null);assert.equal(gap.drawdownPeak,null);
});

test("Benchmark không ghép return hai tháng với lợi suất một tháng khi thiếu sao kê", () => {
  const values = new Map([["2026-01-31",100],["2026-02-28",110],["2026-03-31",121]]);
  assert.deepEqual(benchmarkReturns(["2026-01-31","2026-03-31"],values),[null,null]);
});
