import { DomainError } from "./errors";

export const FORECAST_FIELDS = [
  { key: "Target price", vi: "Giá mục tiêu", en: "Target price", column: "target_price", period: null, percent: false, max: 1e16 },
  { key: "Expected dividend per share (2026F)", vi: "Cổ tức kỳ vọng 2026F", en: "Expected DPS 2026F", column: "expected_dps_2026f", period: null, percent: false, max: 1e16 },
  ...(["2026F", "2027F"] as const).flatMap(period => [
    { key: `DPS (${period})`, vi: `DPS ${period}`, en: `DPS ${period}`, column: "dps", period, percent: false, max: 1e16 },
    { key: `Revenue (${period})`, vi: `Doanh thu ${period}`, en: `Revenue ${period}`, column: "revenue", period, percent: false, max: 1e22 },
    { key: `NPAT (${period.replace("F", "A")})`, vi: `LNST ${period}`, en: `NPAT ${period}`, column: "npat", period, percent: false, max: 1e22 },
    { key: `EPS (${period})`, vi: `EPS ${period}`, en: `EPS ${period}`, column: "eps", period, percent: false, max: 1e14 },
    { key: `ROA (${period})`, vi: `ROA ${period}`, en: `ROA ${period}`, column: "roa", period, percent: true, max: 1e4 },
    { key: `ROE (${period})`, vi: `ROE ${period}`, en: `ROE ${period}`, column: "roe", period, percent: true, max: 1e4 },
  ]),
];

export type StockMetadataInput = {
  forecasts?: Record<string, number | null>;
  sortOrder: number;
  symbol: string;
  industry: string | null;
  pm2510: boolean;
  strategy1: boolean;
  strategy2: boolean;
  strategy3: boolean;
  categorize: string | null;
  materialization: string | null;
};

export function validateStockMetadata(value: unknown): StockMetadataInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new DomainError("Dữ liệu cổ phiếu không hợp lệ");
  const v = value as Record<string, unknown>;
  if (typeof v.sortOrder !== "number" || !Number.isInteger(v.sortOrder) || v.sortOrder < 1 || v.sortOrder > 2147483647) {
    throw new DomainError("STT phải là số nguyên dương");
  }
  const symbol = typeof v.symbol === "string" ? v.symbol.trim().toUpperCase() : "";
  if (!/^[A-Z][A-Z0-9]{1,9}$/.test(symbol)) throw new DomainError("Mã cổ phiếu phải gồm 2–10 chữ cái hoặc chữ số, bắt đầu bằng chữ cái");
  const flag = (key: string): boolean => {
    if (typeof v[key] !== "boolean") throw new DomainError("PM và Strategy phải là giá trị bật/tắt");
    return v[key];
  };
  const text = (key: string): string | null => {
    if (v[key] === null) return null;
    if (typeof v[key] !== "string" || v[key].length > 160) throw new DomainError("Ngành, phân loại và thời gian phải là văn bản tối đa 160 ký tự");
    return v[key].trim() || null;
  };
  let forecasts: StockMetadataInput["forecasts"];
  if (v.forecasts !== undefined) {
    if (!v.forecasts || typeof v.forecasts !== "object" || Array.isArray(v.forecasts)) throw new DomainError("Dữ liệu Forecast không hợp lệ");
    forecasts = {};
    for (const [key, value] of Object.entries(v.forecasts)) {
      const field = FORECAST_FIELDS.find(f => f.key === key);
      if (!field) throw new DomainError(`Trường Forecast không hợp lệ: ${key}`);
      if (value !== null && (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) >= field.max ||
        (!["npat", "eps", "roa", "roe"].includes(field.column) && value < 0))) {
        throw new DomainError(`Giá trị Forecast không hợp lệ: ${field.vi}`);
      }
      forecasts[key] = value as number | null;
    }
  }
  return { ...(forecasts === undefined ? {} : { forecasts }), sortOrder: v.sortOrder, symbol, industry: text("industry"), pm2510: flag("pm2510"),
    strategy1: flag("strategy1"), strategy2: flag("strategy2"), strategy3: flag("strategy3"),
    categorize: text("categorize"), materialization: text("materialization") };
}
