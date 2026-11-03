import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { apiError,unauthorized } from "@/lib/api";
import { updateClientAccount } from "@/lib/client-accounts";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}) {
  if(!(await requireAdminApi()))return unauthorized();
  try{const {id}=await params;return NextResponse.json({account:await updateClientAccount(Number(id),await request.json())});}
  catch(error){return apiError(error);}
}
