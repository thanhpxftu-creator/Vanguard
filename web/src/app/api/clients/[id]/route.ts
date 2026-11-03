import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { deleteClient, updateClient, type ClientInput, type SmaInput } from "@/lib/clients";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { id } = await params;
    const body = (await request.json()) as { client: ClientInput; sma?: SmaInput; smaId?: string };
    const result = await updateClient(id, body?.client, body?.sma ? { id: body.smaId, input: body.sma } : undefined);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const { id } = await params;
    return NextResponse.json(await deleteClient(id));
  } catch (err) {
    return apiError(err);
  }
}
