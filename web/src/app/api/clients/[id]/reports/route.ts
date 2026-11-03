import { NextResponse } from "next/server";
import { requireAdminApi, getCurrentUser, canViewClient } from "@/lib/auth";
import { apiError, unauthorized } from "@/lib/api";
import { DomainError } from "@/lib/errors";
import { listClientReports, saveClientReport } from "@/lib/reports";
import { MAX_REPORT_BYTES } from "@/lib/report-input";

export const runtime = "nodejs";
type Context = { params: Promise<{id:string}> };
export async function GET(_request: Request, {params}: Context) {
  const user=await getCurrentUser();
  const {id:clientId}=await params;
  if(!canViewClient(user,clientId))return unauthorized();
  try { const {id}=await params;return NextResponse.json({reports:await listClientReports(id)},{headers:{"Cache-Control":"private, no-store"}}); }
  catch(error) {return apiError(error);}
}
export async function POST(request: Request, {params}: Context) {
  if (!(await requireAdminApi())) return unauthorized();
  try {
    const {id}=await params;
    if (Number(request.headers.get("content-length")) > MAX_REPORT_BYTES+65536) throw new DomainError("File PDF tối đa 20 MB",413);
    const form = await request.formData().catch(()=>{throw new DomainError("Dữ liệu upload không hợp lệ");});
    const file = form.get("file");
    if (!(file instanceof File)) throw new DomainError("Chọn file PDF để tải lên");
    if (file.size>MAX_REPORT_BYTES) throw new DomainError("File PDF tối đa 20 MB",413);
    const month = form.get("month");
    if (typeof month!=="string") throw new DomainError("Chọn tháng báo cáo");
    const report = await saveClientReport(id,month,file.name,new Uint8Array(await file.arrayBuffer()),form.get("replace")==="1");
    return NextResponse.json({report},{status:201});
  } catch(error) {return apiError(error);}
}
