import test from "node:test";
import assert from "node:assert/strict";
import { validateReportFile, validateReportMonth, MAX_REPORT_BYTES } from "./report-input";

test("Tháng báo cáo phải là tháng lịch hợp lệ",()=>{
  assert.equal(validateReportMonth("2026-10"),"2026-10-01");
  for(const value of ["2026-00","2026-13","0000-01","2026-1","2026-10-01",null,202610])assert.throws(()=>validateReportMonth(value));
});
test("PDF kiểm tra dung lượng, phần đầu/cuối file và chuẩn hoá tên",()=>{
  const bytes=Buffer.from("%PDF-1.7\nPDF fixture\n%%EOF\n");
  assert.equal(validateReportFile("C:\\fakepath\\Báo cáo.pdf",bytes),"Báo cáo.pdf");
  assert.equal(validateReportFile("../Báo cáo.PDF",bytes),"Báo cáo.PDF");
  for(const [name,data]of [["report.txt",bytes],["report.pdf",Buffer.alloc(0)],["report.pdf",Buffer.from("not a PDF")],["report.pdf",Buffer.from("%PDF-1.7\ntruncated")]] as const)assert.throws(()=>validateReportFile(name,data));
  assert.throws(()=>validateReportFile("report.pdf",new Uint8Array(MAX_REPORT_BYTES+1)),/20 MB/);
});
