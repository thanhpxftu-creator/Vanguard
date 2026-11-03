import { NextResponse } from "next/server";
import { requireAdminApi, getCurrentUser, canViewClient } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { deleteClientReport, getClientReport } from "@/lib/reports";

export const runtime = "nodejs";
type Context = {params:Promise<{id:string;reportId:string}>};
export async function GET(request:Request,{params}:Context) {
  const user=await getCurrentUser();
  const {id:clientId}=await params;
  if(!canViewClient(user,clientId))return unauthorized();
  try {
    const {id,reportId}=await params;
    const report=await getClientReport(id,reportId);
    const mode=new URL(request.url).searchParams.get("download")==="1" ? "attachment" : "inline";
    const encoded=encodeURIComponent(report.filename).replace(/['()*]/g,c=>`%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    return new Response(new Uint8Array(report.content),{headers:{
      "Content-Type":"application/pdf","Content-Length":String(report.size),
      "Content-Disposition":`${mode}; filename="report-${report.month}.pdf"; filename*=UTF-8''${encoded}`,
      "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"frame-ancestors 'self'",
    }});
  } catch(error) {return apiError(error);}
}
export async function DELETE(_request:Request,{params}:Context) {
  if (!(await requireAdminApi())) return unauthorized();
  try {const {id,reportId}=await params;await deleteClientReport(id,reportId);return NextResponse.json({ok:true});}
  catch(error) {return apiError(error);}
}
