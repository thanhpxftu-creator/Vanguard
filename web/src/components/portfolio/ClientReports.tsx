"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ClientReport } from "@/lib/reports";
import { MAX_REPORT_BYTES } from "@/lib/report-input";
import type { Lang } from "@/lib/i18n";

function ReportConfirmation({ title, message, confirmLabel, cancelLabel, busy, onCancel, onConfirm }: {
  title:string; message:string; confirmLabel:string; cancelLabel:string; busy:boolean; onCancel:()=>void; onConfirm:()=>Promise<void>;
}) {
  const ref=useRef<HTMLDialogElement>(null);const cancel=useRef<HTMLButtonElement>(null);const id=useId();
  useEffect(()=>{
    const element=ref.current;const overflow=document.body.style.overflow;
    element?.showModal();cancel.current?.focus();document.body.style.overflow="hidden";
    return ()=>{element?.close();document.body.style.overflow=overflow;};
  },[]);
  return <dialog ref={ref} className="save-success-dialog delete-confirm-dialog" role="alertdialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
    onCancel={event=>{event.preventDefault();if(!busy)onCancel();}}>
    <div className="save-success-icon delete-confirm-icon" aria-hidden="true">!</div>
    <h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{message}</p>
    <div className="save-success-actions"><button ref={cancel} className="ghost-btn" disabled={busy} onClick={onCancel}>{cancelLabel}</button>
      <button className="danger-btn delete-confirm-submit" disabled={busy} onClick={onConfirm}>{confirmLabel}</button></div>
  </dialog>;
}

export function ClientReports({ clientId, clientName, reports, defaultMonth, lang, readOnly=false }: {
  clientId:string;clientName:string;reports:ClientReport[];defaultMonth:string;lang:Lang;readOnly?:boolean;
}) {
  const L=(vi:string,en:string)=>lang==="vi"?vi:en;
  const id=useId();const fileInput=useRef<HTMLInputElement>(null);
  const [items,setItems]=useState(reports);
  const [selectedId,setSelectedId]=useState(reports[0]?.id??"");
  const [month,setMonth]=useState(defaultMonth);
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [confirmation,setConfirmation]=useState<"replace"|"delete"|null>(null);
  const [status,setStatus]=useState<{ok:boolean;text:string}|null>(null);
  const selected=items.find(item=>item.id===selectedId);
  const existing=items.find(item=>item.month===month);
  const monthLabel=(value:string)=>`${value.slice(5,7)}/${value.slice(0,4)}`;
  const sizeLabel=(size:number)=>size<1024*1024?`${(size/1024).toLocaleString(lang==="vi"?"vi-VN":"en-US",{maximumFractionDigits:1})} KB`:`${(size/1024/1024).toLocaleString(lang==="vi"?"vi-VN":"en-US",{maximumFractionDigits:2})} MB`;
  const base=`/api/clients/${encodeURIComponent(clientId)}/reports`;
  const pdfUrl=selected?`${base}/${selected.id}?v=${encodeURIComponent(selected.uploadedAt)}`:"";
  async function upload(replace=false) {
    if(readOnly||!file||busy)return;
    setBusy(true);setStatus(null);
    try {
      const form=new FormData();form.set("month",month);form.set("file",file);if(replace)form.set("replace","1");
      const response=await fetch(base,{method:"POST",body:form});const data=await response.json();
      if(!response.ok)throw new Error(data.error??L("Không tải lên được PDF","Could not upload PDF"));
      const report=data.report as ClientReport;
      setItems(current=>[report,...current.filter(item=>item.month!==report.month)].sort((a,b)=>b.month.localeCompare(a.month)));
      setSelectedId(report.id);setFile(null);if(fileInput.current)fileInput.current.value="";
      setStatus({ok:true,text:L(`Đã ${replace?"thay thế":"tải lên"} báo cáo tháng ${monthLabel(report.month)} cho ${clientName}.`,`${replace?"Replaced":"Uploaded"} ${monthLabel(report.month)} report for ${clientName}.`)});
    } catch(error) {setStatus({ok:false,text:(error as Error).message});}
    finally {setBusy(false);setConfirmation(null);}
  }
  function submit(event:React.FormEvent) {
    event.preventDefault();if(readOnly||!file||busy)return;
    if(file.size>MAX_REPORT_BYTES||file.size===0||!file.name.toLowerCase().endsWith(".pdf")) {
      setStatus({ok:false,text:L("Chọn file PDF không trống, tối đa 20 MB.","Choose a non-empty PDF up to 20 MB.")});return;
    }
    if(existing)setConfirmation("replace");else void upload();
  }
  async function remove() {
    if(readOnly||!selected||busy)return;
    setBusy(true);setStatus(null);
    try {
      const response=await fetch(`${base}/${selected.id}`,{method:"DELETE"});const data=await response.json();
      if(!response.ok)throw new Error(data.error??L("Không xoá được báo cáo","Could not delete report"));
      const remaining=items.filter(item=>item.id!==selected.id);setItems(remaining);setSelectedId(remaining[0]?.id??"");
      setStatus({ok:true,text:L(`Đã xoá báo cáo tháng ${monthLabel(selected.month)}.`,`Deleted the ${monthLabel(selected.month)} report.`)});
    } catch(error) {setStatus({ok:false,text:(error as Error).message});}
    finally {setBusy(false);setConfirmation(null);}
  }
  return <section id="client-monthly-reports" className="card client-reports" aria-labelledby={`${id}-title`}>
    <div className="card-title"><div><h3 id={`${id}-title`}>{readOnly?L("Báo cáo hàng tháng","Monthly reports"):L("Thông tin hàng tháng","Monthly reports")}</h3>
      <p className="source-note">{L(`Báo cáo PDF của ${clientName} · ${clientId}`,`PDF reports for ${clientName} · ${clientId}`)}</p></div><span className="badge">PDF · {items.length} {L("báo cáo","reports")}</span></div>
    {!readOnly&&<form onSubmit={submit} className="report-upload-form">
      <fieldset disabled={busy}>
        <label htmlFor={`${id}-month`}>{L("Tháng báo cáo","Report month")}<input id={`${id}-month`} type="month" required value={month} onChange={e=>{setMonth(e.target.value);setStatus(null);}} /></label>
        <label className="report-file-field" htmlFor={`${id}-file`}>{L("Chọn file PDF","Choose PDF")}<input ref={fileInput} id={`${id}-file`} type="file" accept="application/pdf,.pdf" required onChange={e=>{setFile(e.target.files?.[0]??null);setStatus(null);}} /></label>
        <button type="submit" className="primary-btn" disabled={busy||!file||!month}>{busy?L("Đang xử lý…","Processing…"):existing?L("Tải lên thay thế","Replace PDF"):L("Tải PDF lên","Upload PDF")}</button>
      </fieldset>
      <p className="source-note">{L("Tối đa 20 MB/file. PDF giữ nguyên bố cục; số liệu trong file không tự cập nhật vào danh mục.","Up to 20 MB per file. Original PDF layout is preserved; figures do not automatically update the portfolio.")}</p>
      {existing&&<p className="report-existing-note">{L(`Tháng ${monthLabel(month)} đã có file “${existing.filename}”. Tải lên sẽ yêu cầu xác nhận thay thế.`,`${monthLabel(month)} already has “${existing.filename}”. Uploading requires confirmation to replace it.`)}</p>}
    </form>}
    {status&&<div className={`report-status ${status.ok?"success":"error"}`} role={status.ok?"status":"alert"}>{status.text}</div>}
    {items.length===0?<div className="report-empty"><span aria-hidden="true">▤</span><h4>{L("Chưa có báo cáo PDF","No PDF reports yet")}</h4><p>{readOnly?L("Báo cáo sẽ được cập nhật tại đây sau mỗi kỳ.","Your reports will be available here after each reporting period."):L("Chọn tháng và tải báo cáo của khách hàng lên để xem tại đây.","Choose a month and upload this client’s report to view it here.")}</p></div>:<>
      <div className="report-view-toolbar">
        <label htmlFor={`${id}-selected`}>{L("Báo cáo đã lưu","Saved reports")}<select id={`${id}-selected`} aria-label={L("Báo cáo đã lưu","Saved reports")} value={selectedId} disabled={busy} onChange={e=>{setSelectedId(e.target.value);setStatus(null);}}>
          {items.map(item=><option key={item.id} value={item.id}>{monthLabel(item.month)} · {item.filename}</option>)}
        </select></label>
        {selected&&<div className="report-view-actions"><a className="ghost-btn" href={pdfUrl} target="_blank" rel="noopener noreferrer">{L("Mở PDF","Open PDF")} ↗</a>
          <a className="ghost-btn" href={`${pdfUrl}&download=1`}>{L("Tải xuống","Download")}</a>
          {!readOnly&&<button className="danger-btn" disabled={busy} onClick={()=>setConfirmation("delete")}>{L("Xoá báo cáo","Delete report")}</button>}</div>}
      </div>
      {selected&&<>
        <div className="report-file-meta"><span>{selected.filename}</span><span>{sizeLabel(selected.size)} · {L("Cập nhật","Updated")} {new Date(selected.uploadedAt).toLocaleString(lang==="vi"?"vi-VN":"en-US",{timeZone:"Asia/Ho_Chi_Minh"})}</span></div>
        <iframe key={pdfUrl} className="report-pdf-viewer" src={`${pdfUrl}#view=FitH`} title={L(`Báo cáo PDF ${clientName} tháng ${monthLabel(selected.month)}`,`${clientName} PDF report for ${monthLabel(selected.month)}`)} />
        <p className="source-note">{L("Nếu trình duyệt không hiển thị PDF, chọn “Mở PDF” hoặc “Tải xuống”.","If your browser cannot display the PDF, choose Open PDF or Download.")}</p>
      </>}
    </>}
    {!readOnly&&confirmation&&<ReportConfirmation busy={busy} cancelLabel={L("Huỷ","Cancel")}
      title={confirmation==="delete"?L("Bạn có chắc chắn muốn xoá không?","Are you sure you want to delete?"):L("Thay thế báo cáo tháng này?","Replace this month’s report?")}
      message={confirmation==="delete"?L(`Xoá file “${selected?.filename}” của ${clientName}. Không hoàn tác được.`,`Delete “${selected?.filename}” for ${clientName}. This cannot be undone.`):L(`File PDF cũ của tháng ${monthLabel(month)} sẽ được thay bằng “${file?.name}”.`,`The current ${monthLabel(month)} PDF will be replaced by “${file?.name}”.`)}
      confirmLabel={busy?L("Đang xử lý…","Processing…"):confirmation==="delete"?L("Xác nhận xoá","Confirm deletion"):L("Xác nhận thay thế","Confirm replacement")}
      onCancel={()=>setConfirmation(null)} onConfirm={confirmation==="delete"?remove:()=>upload(true)} />}
  </section>;
}
