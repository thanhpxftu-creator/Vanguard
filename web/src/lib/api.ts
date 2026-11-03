import { NextResponse } from "next/server";
import { DomainError } from "./errors";

// Chuyển lỗi nghiệp vụ thành phản hồi JSON có mã trạng thái, lỗi khác trả 500
export function apiError(err: unknown) {
  if (err instanceof SyntaxError) return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  if (err instanceof DomainError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error(err);
  return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
}

export const unauthorized = () => NextResponse.json({ error: "Không có quyền" }, { status: 403 });
