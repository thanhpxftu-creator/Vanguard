import { DomainError } from "./errors";
import type { Flow, PositionIn } from "./engine";

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function isMonthEnd(value: string): boolean {
  return isDate(value) && new Date(Date.parse(`${value}T00:00:00Z`) + 86400000).getUTCDate() === 1;
}
export function nextMonthEnd(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 2, 0)).toISOString().slice(0, 10);
}
export function money(value: unknown, label: string, min = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > 1e18) throw new DomainError(`${label} không hợp lệ`);
  return Math.round(value * 100) / 100;
}
const quantityValue = (value: unknown, label: string) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0.0001 || value > 1e12) throw new DomainError(`${label} không hợp lệ`);
  return Math.round(value * 10000) / 10000;
};
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new DomainError("Dữ liệu sao kê không hợp lệ");
  return value as Record<string, unknown>;
};
const symbolOf = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) throw new DomainError("Thiếu mã cổ phiếu");
  return value.trim().toUpperCase();
};
const rows = (value: unknown): Record<string, unknown>[] => {
  if (!Array.isArray(value)) throw new DomainError("Vị thế, dòng vốn và giao dịch phải là danh sách");
  return value.map(object);
};
export function validateStatement(value: unknown) {
  const v = object(value);
  if (!isDate(v.asOf) || !isMonthEnd(v.asOf)) throw new DomainError("Kỳ báo cáo phải là ngày cuối tháng hợp lệ");
  const asOf = v.asOf;
  const inMonth = (date: unknown): date is string => isDate(date) && date.slice(0, 7) === asOf.slice(0, 7);
  const positions: PositionIn[] = rows(v.positions).map(p => {
    const symbol = symbolOf(p.symbol);
    if (p.quantity === null && p.price === null) {
      return { symbol, quantity: null, price: null, marketValue: money(p.marketValue, `Giá trị ${symbol}`) };
    }
    const quantity = quantityValue(p.quantity, `Số lượng ${symbol}`);
    const price = money(p.price, `Giá ${symbol}`);
    return { symbol, quantity, price, marketValue: money(quantity * price, `Giá trị ${symbol}`) };
  });
  if (new Set(positions.map(p => p.symbol)).size !== positions.length) throw new DomainError("Có mã cổ phiếu bị trùng");
  const flows: Flow[] = rows(v.flows).map(f => {
    if (!inMonth(f.date)) throw new DomainError("Ngày góp/rút vốn phải nằm trong tháng của kỳ báo cáo");
    if (f.type !== "Contribution" && f.type !== "Withdrawal") throw new DomainError("Loại dòng vốn không hợp lệ");
    return { date: f.date, type: f.type, amount: money(f.amount, "Số tiền góp/rút vốn", 0.01) };
  });
  const trades = rows(v.trades).map(t => {
    if (!inMonth(t.date)) throw new DomainError("Ngày giao dịch phải nằm trong tháng của kỳ báo cáo");
    if (t.side !== "MUA" && t.side !== "BÁN" && t.side !== "QUYỀN") throw new DomainError("Loại giao dịch không hợp lệ");
    const symbol = symbolOf(t.symbol);
    const quantity = quantityValue(t.quantity, `Số lượng giao dịch ${symbol}`);
    const price = money(t.price, `Giá giao dịch ${symbol}`);
    return { date: t.date, symbol, side: t.side, quantity, price, value: money(quantity * price, "Giá trị giao dịch") };
  });
  if (v.statementName !== undefined && typeof v.statementName !== "string") throw new DomainError("Tên sao kê không hợp lệ");
  return { asOf, statementName: (v.statementName as string | undefined)?.trim() || null,
    cash: money(v.cash, "Cash"), margin: money(v.margin, "Margin principal"),
    beginningNav: money(v.beginningNav, "NAV đầu kỳ"), positions, flows, trades };
}
