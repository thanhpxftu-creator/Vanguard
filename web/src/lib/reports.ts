import { query, withTx } from "./db";
import { DomainError } from "./errors";
import { validateReportFile, validateReportMonth } from "./report-input";

export type ClientReport = { id: string; month: string; filename: string; size: number; uploadedAt: string };
const columns = `id,to_char(report_month,'YYYY-MM') as month,filename,file_size as size,updated_at as "uploadedAt"`;
type ReportRow = Omit<ClientReport,"uploadedAt"> & { uploadedAt: Date };
const metadata = (row: ReportRow): ClientReport => ({ ...row,uploadedAt:row.uploadedAt.toISOString() });
export async function listClientReports(clientId: string): Promise<ClientReport[]> {
  return (await query<ReportRow>(`select ${columns} from app.client_reports where client_id=$1 order by report_month desc`,[clientId])).map(metadata);
}
export async function saveClientReport(clientId: string, month: string, filename: string, content: Uint8Array, replace = false): Promise<ClientReport> {
  const date = validateReportMonth(month);
  const cleanName = validateReportFile(filename,content);
  try {
    return await withTx(async db => {
      const client = await db.query("select id from app.clients where id=$1 for key share",[clientId]);
      if (!client.rowCount) throw new DomainError("Không tìm thấy khách hàng",404);
      const result = await db.query<ReportRow>(`insert into app.client_reports(client_id,report_month,filename,file_size,content)
        values($1,$2,$3,$4,$5)
        ${replace ? "on conflict(client_id,report_month) do update set filename=excluded.filename,file_size=excluded.file_size,content=excluded.content,updated_at=clock_timestamp()" : ""}
        returning ${columns}`,[clientId,date,cleanName,content.byteLength,Buffer.from(content)]);
      return metadata(result.rows[0]);
    });
  } catch(error) {
    if ((error as {code?:string}).code === "23505") throw new DomainError("Tháng này đã có báo cáo; chọn thay thế để cập nhật file",409);
    throw error;
  }
}
function checkId(id: string) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new DomainError("Không tìm thấy báo cáo",404);
}
export async function getClientReport(clientId: string, id: string): Promise<ClientReport & {content:Buffer}> {
  checkId(id);
  const rows = await query<ReportRow & {content:Buffer}>(`select ${columns},content from app.client_reports where client_id=$1 and id=$2`,[clientId,id]);
  if (!rows[0]) throw new DomainError("Không tìm thấy báo cáo",404);
  const {content,...row} = rows[0];return {...metadata(row),content};
}
export async function deleteClientReport(clientId: string, id: string) {
  checkId(id);
  const rows = await query("delete from app.client_reports where client_id=$1 and id=$2 returning id",[clientId,id]);
  if (!rows.length) throw new DomainError("Không tìm thấy báo cáo",404);
}
