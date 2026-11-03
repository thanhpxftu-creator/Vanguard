"use client";
import { useEffect,useId,useRef,useState } from "react";
import type { ClientAccount } from "@/lib/client-accounts";
import type { Lang } from "@/lib/i18n";
type Client={id:string;name:string;accountNo:string};
export function ClientAccounts({accounts,clients,lang}:{accounts:ClientAccount[];clients:Client[];lang:Lang}) {
  const L=(vi:string,en:string)=>lang==="vi"?vi:en;
  const [items,setItems]=useState(accounts),[clientId,setClientId]=useState("");
  const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false);
  const [editing,setEditing]=useState<ClientAccount|null>(null),[status,setStatus]=useState<{ok:boolean;text:string}|null>(null);
  async function create(event:React.FormEvent) {
    event.preventDefault();if(busy)return;setBusy(true);setStatus(null);
    try {
      const res=await fetch("/api/accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId,email,password})});const data=await res.json();
      if(!res.ok)throw new Error(data.error);setItems(current=>[...current,data.account]);setEmail("");setPassword("");setClientId("");
      setStatus({ok:true,text:L(`Đã tạo tài khoản chỉ xem ${data.account.email} cho ${data.account.clientName}.`,`Created read-only account ${data.account.email} for ${data.account.clientName}.`)});
    } catch(error){setStatus({ok:false,text:(error as Error).message});}finally{setBusy(false);}
  }
  return <>
    <div className="page-head"><div className="page-title"><h2>{L("Tài khoản Client · Quyền chỉ xem","Client accounts · Read-only access")}</h2><p>{L("Mỗi tài khoản chỉ xem các SMA và báo cáo PDF của Client được gán. Mọi thao tác ghi dữ liệu đều bị chặn ở máy chủ.","Each account can only view its assigned client’s SMAs and PDF reports. All data writes are denied by the server.")}</p></div></div>
    <section className="card"><div className="card-title"><h3>{L("Tạo tài khoản Client","Create client account")}</h3></div>
      {clients.length===0?<p>{L("Tạo Client trong INPUT DATA trước khi cấp tài khoản.","Create a client in INPUT DATA first.")}</p>:<form onSubmit={create}>
        <fieldset className="account-form-grid" disabled={busy}>
          <label>{L("Gán Client","Assigned client")}<select aria-label={L("Gán Client","Assigned client")} required value={clientId} onChange={e=>setClientId(e.target.value)}><option value="">{L("Chọn Client…","Choose client…")}</option>{clients.map(c=><option key={c.id} value={c.id}>{c.id} · {c.name} · {c.accountNo}</option>)}</select></label>
          <label>Email<input type="email" required maxLength={254} autoComplete="off" value={email} onChange={e=>setEmail(e.target.value)} /></label>
          <label>{L("Mật khẩu","Password")}<input type="password" required minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
          <button type="submit" className="primary-btn">{busy?L("Đang tạo…","Creating…"):L("Tạo tài khoản chỉ xem","Create read-only account")}</button>
        </fieldset><p className="source-note">{L("Mật khẩu từ 10 ký tự. Tài khoản này không có quyền thêm, sửa, xoá hoặc upload.","Password: at least 10 characters. This account cannot create, edit, delete or upload.")}</p>
      </form>}
    </section>
    {status&&<div className={`report-status ${status.ok?"success":"error"}`} role={status.ok?"status":"alert"}>{status.text}</div>}
    <section className="card"><div className="card-title"><h3>{L("Tài khoản đã cấp","Assigned accounts")}</h3><span className="meta">{items.length}</span></div>
      <div className="master-table-wrap"><table className="master-table"><thead><tr><th>Email</th><th>Client</th><th>{L("Quyền","Access")}</th><th>{L("Trạng thái","Status")}</th><th>{L("Thao tác","Actions")}</th></tr></thead><tbody>
        {items.map(item=><tr key={item.id}><td>{item.email}</td><td>{item.clientId} · {item.clientName??L("Chưa gán","Unassigned")}</td><td><span className="badge">{L("Chỉ xem","Read only")}</span></td><td className={item.isActive?"pos":"neg"}>{item.isActive?L("Đang hoạt động","Active"):L("Đã khoá","Locked")}</td><td><button className="ghost-btn" onClick={()=>setEditing(item)}>{L("Sửa quyền / mật khẩu","Edit access / password")}</button></td></tr>)}
        {!items.length&&<tr><td colSpan={5}>{L("Chưa cấp tài khoản Client nào.","No client accounts yet.")}</td></tr>}
      </tbody></table></div>
    </section>
    {editing&&<AccountEdit account={editing} clients={clients} lang={lang} onClose={()=>setEditing(null)} onSaved={account=>{setItems(current=>current.map(item=>item.id===account.id?account:item));setEditing(null);setStatus({ok:true,text:L(`Đã cập nhật ${account.email}. Các phiên đăng nhập cũ đã được thu hồi.`,`Updated ${account.email}. Previous sessions have been revoked.`)});}} />}
  </>;
}
function AccountEdit({account,clients,lang,onClose,onSaved}:{account:ClientAccount;clients:Client[];lang:Lang;onClose:()=>void;onSaved:(account:ClientAccount)=>void}) {
  const L=(vi:string,en:string)=>lang==="vi"?vi:en;const ref=useRef<HTMLDialogElement>(null);const id=useId();
  const [clientId,setClientId]=useState(account.clientId??""),[active,setActive]=useState(account.isActive),[password,setPassword]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  useEffect(()=>{const element=ref.current,overflow=document.body.style.overflow;element?.showModal();document.body.style.overflow="hidden";return()=>{element?.close();document.body.style.overflow=overflow;};},[]);
  async function save(event:React.FormEvent) {
    event.preventDefault();if(busy)return;setBusy(true);setError("");
    try{const res=await fetch(`/api/accounts/${account.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId,isActive:active,password})});const data=await res.json();if(!res.ok)throw new Error(data.error);onSaved(data.account);}catch(err){setError((err as Error).message);}finally{setBusy(false);}
  }
  return <dialog ref={ref} className="save-success-dialog stock-edit-dialog" aria-labelledby={`${id}-title`} onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
    <h2 id={`${id}-title`}>{L("Sửa quyền / mật khẩu","Edit access / password")}</h2><p>{account.email}</p>
    <form onSubmit={save}><fieldset disabled={busy} className="account-edit-fields">
      <label>{L("Gán Client","Assigned client")}<select aria-label={L("Gán Client","Assigned client")} value={clientId} required onChange={e=>setClientId(e.target.value)}><option value="">{L("Chọn Client…","Choose client…")}</option>{clients.map(c=><option key={c.id} value={c.id}>{c.id} · {c.name}</option>)}</select></label>
      <label>{L("Mật khẩu mới (để trống nếu giữ nguyên)","New password (leave blank to keep)")}<input type="password" minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <label className="account-active"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} />{L("Cho phép đăng nhập","Allow sign-in")}</label>
    </fieldset><p className="source-note">{L("Quyền luôn là chỉ xem. Lưu thay đổi sẽ thu hồi các phiên đăng nhập hiện tại.","Access is always read only. Saving revokes current sessions.")}</p>
      {error&&<div className="md-status" role="alert">{error}</div>}
      <div className="save-success-actions"><button type="button" className="ghost-btn" disabled={busy} onClick={onClose}>{L("Huỷ","Cancel")}</button><button type="submit" className="primary-btn" disabled={busy}>{busy?L("Đang lưu…","Saving…"):L("Lưu thay đổi","Save changes")}</button></div>
    </form>
  </dialog>;
}
