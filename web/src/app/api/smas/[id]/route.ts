import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { updateSma, type SmaInput } from "@/lib/clients";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { id } = await params;
    const body = (await request.json()) as { sma: SmaInput };
    await updateSma(id, body.sma);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
