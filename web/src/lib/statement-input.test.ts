import test from "node:test";
import assert from "node:assert/strict";
import { isDate, validateStatement } from "./statement-input";
import { modifiedDietz, windowStats, type Period } from "./engine";
import { mergePeriods, type PeriodFull } from "./portfolio";

const base = { asOf: "2026-10-31", cash: 100, margin: 0, beginningNav: 100, positions: [], flows: [], trades: [] };
test("Từ chối ngày không tồn tại, kỳ giữa tháng và giao dịch sai tháng", () => {
  assert.equal(isDate("2026-02-31"), false); assert.equal(isDate("2024-02-29"), true);
  for (const patch of [{ asOf: "2026-02-31" }, { asOf: "2026-10-15" }, { cash: null }, { cash: "100" },
    { trades: [{ date: "2026-09-30", symbol: "MBB", side: "MUA", quantity: 1, price: 1 }] },
    { flows: [{ date: "2026-10-31", type: "Withdrawal", amount: 0 }] }]) {
    assert.throws(() => validateStatement({ ...base, ...patch }));
  }
  for (const value of [null, {}, [], "invalid"]) assert.throws(() => validateStatement(value));
});
test("Giữ giá trị lịch sử khi thiếu cả số lượng và giá; không âm thầm bỏ dòng sai", () => {
  const clean = validateStatement({ ...base, positions: [{ symbol: "MBB", quantity: null, price: null, marketValue: 100000 }] });
  assert.equal(clean.positions[0].marketValue, 100000); assert.equal(clean.positions[0].quantity, null);
  for (const p of [{ quantity: null, price: 10 }, { quantity: 0, price: 10 }, { quantity: null, price: null }]) {
    assert.throws(() => validateStatement({ ...base, positions: [{ symbol: "MBB", ...p }] }));
  }
  const tiny = validateStatement({ ...base, positions: [{ symbol: "MBB", quantity: 0.0001, price: 10000 }] });
  assert.equal(tiny.positions[0].marketValue, 1);
});
test("Rút hết tiền cuối tháng có lợi suất 0; không tính trên mẫu số âm", () => {
  assert.equal(modifiedDietz(100, 0, [{ date: "2026-10-31", type: "Withdrawal", amount: 100 }], "2026-10-31"), 0);
  assert.equal(modifiedDietz(100, 0, [{ date: "2026-10-01", type: "Withdrawal", amount: 200 }], "2026-10-31"), null);
});
test("Không gắn nhãn 3M/SI/YTD khi chuỗi thiếu tháng ở giữa", () => {
  const series = ["2026-06-30", "2026-08-31", "2026-09-30"].map(asOf => ({ ...base, asOf, aum: 100, nav: 100, ret: 0.1 })) as Period[];
  assert.equal(windowStats(series, "3M").ret, null); assert.equal(windowStats(series, "SI").ret, null); assert.equal(windowStats(series, "YTD").ret, null);
});
test("Gộp SMA thiếu kỳ: tổng vị thế bằng equity và không lặp giao dịch cũ", () => {
  const p = (smaId: string, asOf: string, value: number): PeriodFull => ({ ...base, smaId, asOf, aum: value+100, nav: value+100, beginningNav: value+100,
    ret: 0, equity: value, statementName: null, source: "statement", positions: [{ symbol: "MBB", quantity: value/10, price: 10, marketValue: value }],
    trades: [{ smaId, asOf, date: asOf, symbol: "MBB", side: "MUA", quantity: value/10, price: 10, value }] });
  const merged = mergePeriods([[p("A","2026-09-30",100),p("A","2026-10-31",110)],[p("B","2026-09-30",200)]]);
  const latest = merged[1];
  assert.equal(latest.equity,310); assert.equal(latest.positions[0].marketValue,310);
  assert.equal(latest.aum,latest.cash+latest.equity); assert.equal(latest.trades.length,1);
});

test("YTD/SI không bỏ qua lợi suất null nằm giữa chuỗi", () => {
  const series = ["2026-07-31", "2026-08-31", "2026-09-30"].map((asOf,i) => ({ ...base, asOf, aum:100,nav:100,ret:i === 1 ? null : .1 })) as Period[];
  assert.equal(windowStats(series,"SI").ret,null);assert.equal(windowStats(series,"YTD").ret,null);
});
