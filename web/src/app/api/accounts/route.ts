import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { apiError,unauthorized } from "@/lib/api";
import { createClientAccount,listClientAccounts } from "@/lib/client-accounts";
export async function GET() {
  if(!(await requireAdminApi()))return unauthorized();
  return NextResponse.json({accounts:await listClientAccounts()},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:Request) {
  if(!(await requireAdminApi()))return unauthorized();
  try{return NextResponse.json({account:await createClientAccount(await request.json())},{status:201});}
  catch(error){return apiError(error);}
}
