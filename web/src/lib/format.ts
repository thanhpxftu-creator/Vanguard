import type { Lang } from "./i18n";

const cache = new Map<string, Intl.NumberFormat>();

function fmt(lang: Lang, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${lang}:${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", options);
    cache.set(key, f);
  }
  return f;
}

export function nullable<T>(value: T | null | undefined, fn: (v: T) => string): string {
  return value === null || value === undefined || Number.isNaN(value as number) ? "—" : fn(value);
}

// Phần trăm từ số thập phân (0.12 -> 12,00%)
export function pct(lang: Lang, value: number | null | undefined, digits = 2): string {
  return nullable(value, (v) => fmt(lang, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(v));
}

// Phần trăm đã là số 0-100
export function pctRaw(lang: Lang, value: number | null | undefined, digits = 2): string {
  return nullable(value, (v) => `${fmt(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(v)}%`);
}

export function num(lang: Lang, value: number | null | undefined, digits = 0): string {
  return nullable(value, (v) => fmt(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v));
}

export function multiple(lang: Lang, value: number | null | undefined): string {
  return nullable(value, (v) => `${fmt(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)}x`);
}

// Giá cổ phiếu tính bằng đồng (VND), không có phần thập phân
export function price(lang: Lang, value: number | null | undefined): string {
  return num(lang, value, 0);
}

// Giá trị lớn quy về tỷ đồng
export function bn(lang: Lang, value: number | null | undefined, digits = 2): string {
  return nullable(value, (v) => `${fmt(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v / 1e9)} ${lang === "vi" ? "tỷ" : "bn"}`);
}

export function trillion(lang: Lang, value: number | null | undefined): string {
  return nullable(value, (v) => `${fmt(lang, { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(v / 1e12)} ${lang === "vi" ? "nghìn tỷ" : "trn"}`);
}

// Định dạng một ô theo kiểu trong STOCK_COLUMN_GROUPS (fmt của mockup)
export function formatByFmt(lang: Lang, fmt: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  switch (fmt) {
    case "flag":
      return value === true ? "✓" : "—";
    case "int":
    case "integer":
      return num(lang, Number(value), 0);
    case "money":
      return bn(lang, Number(value));
    case "price":
      return price(lang, Number(value));
    case "percent":
    case "percent100":
      return pct(lang, Number(value));
    case "multiple":
      return multiple(lang, Number(value));
    default:
      return String(value);
  }
}
