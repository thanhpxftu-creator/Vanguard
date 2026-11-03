import { DomainError } from "./errors";

export const MAX_REPORT_BYTES = 20 * 1024 * 1024;
export function validateReportMonth(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(value) || value.startsWith("0000")) throw new DomainError("Chọn tháng báo cáo hợp lệ");
  return `${value}-01`;
}
export function validateReportFile(filename: string, content: Uint8Array): string {
  const name = filename.split(/[\\/]/).pop()?.replace(/[\u0000-\u001f\u007f]/g, "").trim() ?? "";
  if (!name.toLowerCase().endsWith(".pdf") || name.length > 240) throw new DomainError("Chỉ nhận file PDF, tên tối đa 240 ký tự");
  if (content.byteLength === 0) throw new DomainError("File PDF đang trống");
  if (content.byteLength > MAX_REPORT_BYTES) throw new DomainError("File PDF tối đa 20 MB", 413);
  const prefix = Buffer.from(content.subarray(0, 8)).toString("ascii");
  const suffix = Buffer.from(content.subarray(Math.max(0,content.length-1024))).toString("ascii");
  if (!/^%PDF-[12]\.[0-9]/.test(prefix) || !suffix.includes("%%EOF")) throw new DomainError("Nội dung file không phải PDF hoặc file chưa đầy đủ");
  return name;
}
