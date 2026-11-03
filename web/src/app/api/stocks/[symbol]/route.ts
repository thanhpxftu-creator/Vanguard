import { NextResponse } from "next/server";
import { canReadStock, getCurrentUser, requireAdminApi } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { DomainError } from "@/lib/errors";
import { getStock, getStockHistory, updateStockMetadata } from "@/lib/stocks";

export async function GET(_req: Request, { params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  if (!(await canReadStock(await getCurrentUser(), symbol.toUpperCase()))) return unauthorized();
  const record = await getStock(symbol.toUpperCase());
  if (!record) return NextResponse.json({ error: "Không tìm thấy mã" }, { status: 404 });
  const history = await getStockHistory(symbol.toUpperCase());
  return NextResponse.json({ record, history }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ symbol: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { symbol } = await params;
    const body: unknown = await request.json().catch(() => { throw new DomainError("JSON không hợp lệ"); });
    const savedSymbol = await updateStockMetadata(symbol.toUpperCase(), body);
    return NextResponse.json({ record: await getStock(savedSymbol) });
  } catch (error) {
    return apiError(error);
  }
}
