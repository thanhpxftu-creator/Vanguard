import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { createClient, type ClientInput, type SmaInput } from "@/lib/clients";

export async function POST(request: Request) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const body = (await request.json()) as { client: ClientInput; sma: SmaInput };
    return NextResponse.json(await createClient(body.client, body.sma));
  } catch (err) {
    return apiError(err);
  }
}
