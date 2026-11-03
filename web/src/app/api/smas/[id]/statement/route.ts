import { NextResponse } from "next/server";
import { requireAdminApi, getCurrentUser, canReadSma } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { deleteStatement, getStatementContext, saveStatement, type StatementInput } from "@/lib/clients";

// Dữ liệu điền sẵn cho form sao kê của một SMA tại một kỳ
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user=await getCurrentUser();
  const {id:smaId}=await params;
  if(!(await canReadSma(user,smaId)))return unauthorized();
  try {
    const { id } = await params;
    const asOf = new URL(request.url).searchParams.get("asOf") ?? "";
    return NextResponse.json(await getStatementContext(id, asOf),{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return apiError(err);
  }
}

// Lưu (hoặc ghi đè) snapshot kỳ sao kê
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { id } = await params;
    const body = (await request.json()) as StatementInput;
    return NextResponse.json(await saveStatement(id, body));
  } catch (err) {
    return apiError(err);
  }
}

// Xoá snapshot của một kỳ
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { id } = await params;
    const asOf = new URL(request.url).searchParams.get("asOf") ?? "";
    return NextResponse.json(await deleteStatement(id, asOf));
  } catch (err) {
    return apiError(err);
  }
}
