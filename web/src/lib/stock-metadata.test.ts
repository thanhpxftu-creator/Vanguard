import test from "node:test";
import assert from "node:assert/strict";
import { validateStockMetadata } from "./stock-metadata";

const valid = { sortOrder: 1, symbol: "MBB", industry: "Bank", pm2510: true,
  strategy1: true, strategy2: false, strategy3: false, categorize: "Aggressive", materialization: "Medium-term - Long-term" };

test("Stock Master chuẩn hoá mã, văn bản và cờ boolean", () => {
  const result = validateStockMetadata({ ...valid, symbol: " mbb ", industry: " Bank ", categorize: "  ", materialization: null });
  assert.equal(result.symbol, "MBB"); assert.equal(result.industry, "Bank");
  assert.equal(result.categorize, null); assert.equal(result.materialization, null);
  assert.equal(result.pm2510, true); assert.equal(result.strategy2, false);
});

test("Stock Master từ chối STT, mã, cờ và trường văn bản không hợp lệ", () => {
  for (const patch of [{ sortOrder: 0 }, { sortOrder: 1.5 }, { sortOrder: "1" }, { sortOrder: 2147483648 },
    { symbol: "" }, { symbol: "M BB" }, { symbol: "1MBB" }, { symbol: "MBB';DROP" },
    { strategy1: "false" }, { pm2510: 1 }, { industry: 123 }, { materialization: "x".repeat(161) }]) {
    assert.throws(() => validateStockMetadata({ ...valid, ...patch }));
  }
  for (const input of [null, [], "MBB", {}]) assert.throws(() => validateStockMetadata(input));
});


test("Forecast giữ số 0, số âm và null; từ chối dữ liệu ngoài danh sách", () => {
  const forecasts = { "Target price": 0, "NPAT (2026A)": -100, "EPS (2027F)": -12.5, "ROA (2026F)": 0.153, "DPS (2027F)": null };
  assert.deepEqual(validateStockMetadata({ ...valid, forecasts }).forecasts, forecasts);
  assert.equal(validateStockMetadata(valid).forecasts, undefined);
  for (const forecasts of [[], null, { "Current price": 123 }, { "Revenue (2023A)": 10 },
    { "Target price": -1 }, { "Target price": "123" }, { "Target price": Infinity },
    { "EPS (2027F)": NaN }, { "ROE (2026F)": 10000 }]) {
    assert.throws(() => validateStockMetadata({ ...valid, forecasts }));
  }
});
