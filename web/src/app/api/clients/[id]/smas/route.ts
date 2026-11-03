import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { addSma, type SmaInput } from "@/lib/clients";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { id } = await params;
    const body = (await request.json()) as { sma: SmaInput };
    return NextResponse.json({ smaId: await addSma(id, body.sma) });
  } catch (err) {
    return apiError(err);
  }
}
