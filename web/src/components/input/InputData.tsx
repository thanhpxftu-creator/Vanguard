"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HistoryTable } from "../portfolio/HistoryTable";
import { accountTotals, modifiedDietz, type Flow } from "@/lib/engine";
import { bn, pct } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { ClientRecord, StatementContext } from "@/lib/clients";
import type { HistoryRow } from "@/lib/portfolio";

type StockOption = { symbol: string; name: string; industry: string | null };
type View = "home" | "init" | "monthly";

type PosRow = { symbol: string; quantity: string; price: string; marketValue?: number };
type FlowRow = { date: string; type: "Contribution" | "Withdrawal"; amount: string };
type TradeRow = { date: string; symbol: string; side: "MUA" | "BÁN" | "QUYỀN"; quantity: string; price: string };

const STRATEGIES = ["Value", "Growth", "Balanced", "Other"];
const today = () => new Date().toISOString().slice(0, 10);
const n = (v: string) => (v.trim() === "" ? 0 : Number(v));
const positionValue = (r: PosRow) => r.quantity === "" && r.price === "" && r.marketValue !== undefined ? r.marketValue : n(r.quantity) * n(r.price);
const vnd = (v: number) => `${Math.round(v).toLocaleString("vi-VN")} ₫`;

async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Có lỗi xảy ra");
  return data as T;
}

export function InputData({
  lang,
  clients,
  stocks,
  indices,
  histories,
}: {
  lang: Lang;
  clients: ClientRecord[];
  stocks: StockOption[];
  indices: Array<{ code: string; label: string }>;
  histories: Record<string, HistoryRow[]>;
}) {
  const L = (vi: string, en: string) => (lang === "vi" ? vi : en);
  const [view, setView] = useState<View>("home");
  const [statementSma, setStatementSma] = useState("");

  if (view === "home") {
    return (
      <>
        <div className="page-head">
          <div className="page-title">
            <span className="task-kicker">INPUT DATA</span>
            <h2>{L("Chọn tác vụ", "Choose a task")}</h2>
            <p>{L("Mỗi luồng có biểu mẫu riêng. Khởi tạo hồ sơ một lần; cập nhật số liệu mỗi khi có sao kê tháng mới.", "Each flow has its own form. Create the profile once; update figures whenever a new monthly statement arrives.")}</p>
          </div>
        </div>
        <div className="input-home-grid">
          <article className="input-task-card">
            <div className="task-number">01</div>
            <div>
              <span className="task-kicker">{L("THIẾT LẬP MỘT LẦN", "ONE-TIME SETUP")}</span>
              <h3>{L("Khởi tạo Client / SMA", "Create Client / SMA")}</h3>
              <p>{L("Tạo hồ sơ khách hàng, tài khoản, benchmark và danh mục cổ phiếu thuộc SMA.", "Create the client, account, benchmark and the stocks held in each SMA.")}</p>
              <div className="task-fields"><span>{L("Client & tài khoản", "Client & account")}</span><span>Benchmark</span><span>{L("SMA & Stock Master", "SMA & Stock Master")}</span></div>
              <button className="primary-btn" onClick={() => setView("init")}>{L("Mở khởi tạo Client", "Open client setup")} →</button>
            </div>
          </article>
          <article className="input-task-card">
            <div className="task-number">02</div>
            <div>
              <span className="task-kicker">{L("CẬP NHẬT THEO KỲ", "PERIODIC UPDATE")}</span>
              <h3>{L("Cập nhật sao kê tháng", "Monthly statement update")}</h3>
              <p>{L("Tìm Client, xem chuỗi số liệu đã có, rồi nhập một snapshot mới từ sao kê.", "Find a client, review the existing series, then enter a new snapshot from the statement.")}</p>
              <div className="task-fields"><span>AUM / NAV / Margin</span><span>{L("Vị thế cuối kỳ", "Ending holdings")}</span><span>{L("Góp vốn / rút vốn & giao dịch", "Contributions / withdrawals & trades")}</span></div>
              <button className="primary-btn" onClick={() => setView("monthly")}>{L("Mở cập nhật sao kê", "Open statement update")} →</button>
            </div>
          </article>
        </div>
        <div className="input-note">
          <b>{L("Quy tắc dữ liệu:", "Data rules:")}</b>{" "}
          {L("mã cổ phiếu chỉ lấy từ Stock Master; giá trị thị trường, AUM, NAV và lợi suất được tính từ đầu vào gốc, không nhập lặp số.", "tickers come from Stock Master only; market value, AUM, NAV and returns are calculated from the raw inputs and are never entered twice.")}
        </div>
      </>
    );
  }

  const header = (title: string, kicker: string, desc: string) => (
    <div className="page-head">
      <div className="page-title">
        <button className="back-link" onClick={() => setView("home")}>← {L("Tất cả tác vụ", "All tasks")}</button>
        <span className="task-kicker" style={{ display: "block" }}>{kicker}</span>
        <h2>{title}</h2>
        <p>{desc}</p>
      </div>
    </div>
  );

  return view === "init" ? (
    <>
      {header(L("Khởi tạo Client / SMA", "Create Client / SMA"), L("THIẾT LẬP MỘT LẦN", "ONE-TIME SETUP"), L("Tạo Client và cấu hình SMA một lần. Thông tin này được dùng xuyên suốt các kỳ báo cáo.", "Create the client and configure its SMAs once. This is reused across every reporting period."))}
      <InitForm L={L} clients={clients} stocks={stocks} indices={indices}
        onDone={() => setView("home")}
        onStatement={(smaId) => { setStatementSma(smaId); setView("monthly"); window.scrollTo({ top: 0 }); }} />
    </>
  ) : (
    <>
      {header(L("Cập nhật sao kê tháng", "Monthly statement update"), L("CẬP NHẬT THEO KỲ", "PERIODIC UPDATE"), L("Chọn Client, xem lịch sử theo tháng, rồi ghi nhận số liệu của kỳ sao kê mới.", "Pick a client, review the monthly history, then record the new statement period."))}
      <MonthlyForm L={L} lang={lang} clients={clients} stocks={stocks} histories={histories} initialSmaId={statementSma} />
    </>
  );
}

// ---------- Chọn mã cổ phiếu và vị thế ----------

function StockPicker({
  L,
  stocks,
  selected,
  onToggle,
  searchId,
}: {
  L: (vi: string, en: string) => string;
  stocks: StockOption[];
  selected: Set<string>;
  onToggle: (symbol: string, on: boolean) => void;
  searchId: string;
}) {
  const [q, setQ] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const shown = stocks.filter((s) => `${s.symbol} ${s.industry ?? ""} ${s.name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <input id={searchId} className="id-stock-search" type="search" placeholder={L("Tìm mã / ngành trong Stock Master…", "Search ticker / industry in Stock Master…")} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="id-stock-picks">
        {shown.map((s) => (
          <label key={s.symbol}>
            <input type="checkbox" checked={selected.has(s.symbol)} onChange={(e) => e.target.checked ? onToggle(s.symbol, true) : setRemoving(s.symbol)} />
            <span><b>{s.symbol}</b> · {s.industry ?? ""}</span>
          </label>
        ))}
      </div>
      {removing && <DeleteConfirmation L={L}
        warning={L(`Xoá vị thế ${removing} cùng số lượng và giá đang nhập khỏi biểu mẫu. Thay đổi được ghi nhận khi bạn lưu.`, `Remove ${removing} and its entered quantity and price from the form. Changes take effect when you save.`)}
        onCancel={() => setRemoving(null)}
        onConfirm={() => { onToggle(removing, false); setRemoving(null); }} />}
    </>
  );
}

function PositionTable({
  L,
  rows,
  onChange,
  onRemove,
  priceLabel,
}: {
  L: (vi: string, en: string) => string;
  rows: PosRow[];
  onChange: (symbol: string, patch: Partial<PosRow>) => void;
  onRemove?: (symbol: string) => void;
  priceLabel: string;
}) {
  return (
    <div className="master-table-wrap">
      <table className="master-table md-table">
        <thead>
          <tr>
            <th>{L("Mã", "Ticker")}</th>
            <th className="num">{L("Số lượng", "Quantity")}</th>
            <th className="num">{priceLabel}</th>
            <th className="num">{L("Giá trị thị trường", "Market value")}</th>
            {onRemove && <th />}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={5} className="blank">{L("Chưa chọn mã nào.", "No ticker selected.")}</td></tr>}
          {rows.map((r) => (
            <tr key={r.symbol}>
              <td><b>{r.symbol}</b></td>
              <td className="num"><input type="number" min="0" step="1" value={r.quantity} onChange={(e) => onChange(r.symbol, { quantity: e.target.value })} /></td>
              <td className="num"><input type="number" min="0" step="1" value={r.price} onChange={(e) => onChange(r.symbol, { price: e.target.value })} /></td>
              <td className="num">{vnd(positionValue(r))}{r.quantity === "" && r.price === "" && r.marketValue !== undefined && <span className="cell-sub">{L("Giá trị từ sao kê cũ", "Value from historical statement")}</span>}</td>
              {onRemove && <td><DangerButton L={L} className="ghost-btn" label={L("Xoá", "Remove")}
                warning={L(`Xoá vị thế ${r.symbol} khỏi biểu mẫu. Thay đổi được ghi nhận khi bạn lưu kỳ sao kê.`, `Remove the ${r.symbol} holding from the form. Changes take effect when you save the statement.`)}
                onConfirm={() => onRemove(r.symbol)} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Giữ thứ tự các mã đã chọn; mã mới thêm vào cuối
function usePositions(initial: PosRow[] = []) {
  const [rows, setRows] = useState<PosRow[]>(initial);
  const selected = useMemo(() => new Set(rows.map((r) => r.symbol)), [rows]);
  const toggle = useCallback((symbol: string, on: boolean) => {
    setRows((cur) => (on ? (cur.some((r) => r.symbol === symbol) ? cur : [...cur, { symbol, quantity: "", price: "" }]) : cur.filter((r) => r.symbol !== symbol)));
  }, []);
  const patch = useCallback((symbol: string, p: Partial<PosRow>) => setRows((cur) => cur.map((r) => (r.symbol === symbol ? { ...r, ...p } : r))), []);
  return { rows, setRows, selected, toggle, patch };
}

// Mọi thao tác xoá đều chờ người dùng xác nhận trong popup.
function DeleteConfirmation({ L, warning, busy = false, onCancel, onConfirm }: {
  L: (vi: string, en: string) => string;
  warning: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [submitting, setSubmitting] = useState(false);
  const pending = busy || submitting;
  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    cancelButton.current?.focus();
    document.body.style.overflow = "hidden";
    return () => { element?.close(); document.body.style.overflow = previousOverflow; };
  }, []);
  async function confirm() {
    if (pending) return;
    setSubmitting(true);
    try { await onConfirm(); onCancel(); }
    finally { setSubmitting(false); }
  }
  return (
    <dialog ref={dialog} className="save-success-dialog delete-confirm-dialog" role="alertdialog"
      aria-labelledby={titleId} aria-describedby={descriptionId} aria-busy={pending}
      onCancel={(event) => { event.preventDefault(); if (!pending) onCancel(); }}>
      <div className="save-success-icon delete-confirm-icon" aria-hidden="true">!</div>
      <h2 id={titleId}>{L("Bạn có chắc chắn muốn xoá không?", "Are you sure you want to delete?")}</h2>
      <p id={descriptionId}>{warning}</p>
      <div className="save-success-actions">
        <button ref={cancelButton} type="button" className="ghost-btn" disabled={pending} onClick={onCancel}>{L("Huỷ", "Cancel")}</button>
        <button type="button" className="danger-btn delete-confirm-submit" disabled={pending} onClick={confirm}>
          {pending ? L("Đang xoá…", "Deleting…") : L("Xác nhận xoá", "Confirm deletion")}
        </button>
      </div>
    </dialog>
  );
}

function DangerButton({ L, label, warning, busy = false, className = "danger-btn", onConfirm }: {
  L: (vi: string, en: string) => string;
  label: string;
  warning: string;
  busy?: boolean;
  className?: string;
  onConfirm: () => void | Promise<void>;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => setArmed(true)}>{label}</button>
      {armed && <DeleteConfirmation L={L} warning={warning} busy={busy} onCancel={() => setArmed(false)} onConfirm={onConfirm} />}
    </>
  );
}

function SaveSuccessDialog({ L, message, onDone, onStatement }: {
  L: (vi: string, en: string) => string;
  message: string;
  onDone: () => void;
  onStatement?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => { element?.close(); document.body.style.overflow = previousOverflow; };
  }, []);
  return (
    <dialog ref={dialog} className="save-success-dialog" aria-labelledby="save-success-title" aria-describedby="save-success-description"
      onCancel={(event) => { event.preventDefault(); onDone(); }}>
      <div className="save-success-icon" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <h2 id="save-success-title">{L("Lưu thành công!", "Saved successfully!")}</h2>
      <p id="save-success-description">{message}</p>
      <div className="save-success-actions">
        <button className="ghost-btn" onClick={onDone}>{L("Hoàn tất", "Done")}</button>
        {onStatement && <button className="primary-btn" onClick={onStatement}>{L("Nhập sao kê", "Enter statement")} →</button>}
      </div>
    </dialog>
  );
}

// ---------- Luồng 1: khởi tạo Client / SMA ----------

function InitForm({
  L,
  clients,
  stocks,
  indices,
  onDone,
  onStatement,
}: {
  onDone: () => void;
  onStatement: (smaId: string) => void;
  L: (vi: string, en: string) => string;
  clients: ClientRecord[];
  stocks: StockOption[];
  indices: Array<{ code: string; label: string }>;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"new" | "existing">(clients.length ? "existing" : "new");
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const existing = clients.find((c) => c.id === clientId);
  // "new" nghĩa là SMA mới của Client đang chọn (hoặc của Client mới)
  const [smaChoice, setSmaChoice] = useState<string>(existing?.smas[0]?.id ?? "__new__");

  const [name, setName] = useState("");
  const [broker, setBroker] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [accountType, setAccountType] = useState("Margin");
  const [joined, setJoined] = useState(today());
  const [currency, setCurrency] = useState("VND");
  const [benchmark, setBenchmark] = useState(existing?.benchmark ?? indices[0]?.code ?? "VNINDEX");

  const [smaName, setSmaName] = useState("");
  const [strategy, setStrategy] = useState("Value");
  const [marginAllowed, setMarginAllowed] = useState(true);
  const pos = usePositions();
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ message: string; smaId?: string } | null>(null);

  const selectedSma = mode === "existing" ? existing?.smas.find((s) => s.id === smaChoice) : undefined;

  // Nạp hồ sơ Client và cấu hình SMA đang chọn vào form
  useEffect(() => {
    if (mode === "existing" && existing) {
      setName(existing.name);
      setBroker(existing.broker);
      setAccountNo(existing.accountNo);
      setAccountType(existing.accountType);
      setJoined(existing.joined);
      setCurrency(existing.currency);
      setBenchmark(existing.benchmark);
    } else if (mode === "new") {
      setName("");
      setBroker("");
      setAccountNo("");
      setAccountType("Margin");
      setJoined(today());
      setCurrency("VND");
    }
    if (selectedSma) {
      setSmaName(selectedSma.name);
      setStrategy(selectedSma.strategy);
      setMarginAllowed(selectedSma.marginAllowed);
      const open = selectedSma.openingPositions;
      pos.setRows(
        selectedSma.tickers.map((symbol) => {
          const o = open.find((p) => p.symbol === symbol);
          return { symbol, quantity: o ? String(o.quantity) : "", price: o ? String(o.price) : "" };
        }),
      );
    } else {
      setSmaName("");
      setStrategy("Value");
      setMarginAllowed(true);
      pos.setRows([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, clientId, smaChoice]);

  async function save() {
    if (saving) return;
    setSaving(true);
    setStatus(null);
    const sma = {
      name: smaName,
      strategy,
      marginAllowed,
      tickers: pos.rows.map((r) => r.symbol),
      openingPositions: pos.rows.map((r) => ({ symbol: r.symbol, quantity: n(r.quantity), price: n(r.price) })),
    };
    try {
      if (mode === "new") {
        const res = await send<{ clientId: string; smaId: string }>("/api/clients", "POST", { client: { name, broker, accountNo, accountType, joined, currency, benchmark }, sma });
        setSaved({ smaId: res.smaId, message: L(`Đã lưu ${name} · Client ID ${res.clientId} · SMA ${res.smaId}. Tiếp theo nhập snapshot mở đầu ở Cập nhật sao kê tháng.`, `Saved ${name} · Client ID ${res.clientId} · SMA ${res.smaId}. Next, enter the opening snapshot under Monthly statement update.`) });
      } else {
        if (!existing) throw new Error(L("Chọn Client trước", "Select a client first"));
        const hasSma = smaChoice !== "__new__" || !!smaName.trim();
        const res = await send<{ smaId?: string }>(`/api/clients/${existing.id}`, "PATCH", {
          client: { name, broker, accountNo, accountType, joined, currency, benchmark },
          ...(hasSma ? { sma, smaId: smaChoice === "__new__" ? undefined : smaChoice } : {}),
        });
        setSaved({ smaId: res.smaId, message: L(
          res.smaId ? `Đã cập nhật hồ sơ ${existing.id} và SMA ${res.smaId}.` : `Đã cập nhật hồ sơ ${existing.id}.`,
          res.smaId ? `Updated profile ${existing.id} and SMA ${res.smaId}.` : `Updated profile ${existing.id}.`) });
      }
      router.refresh();
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function removeClient() {
    if (!existing) return;
    setSaving(true);
    setStatus(null);
    try {
      const res = await send<{ smas: number; periods: number }>(`/api/clients/${existing.id}`, "DELETE");
      setStatus({ ok: true, text: L(`Đã xoá ${existing.id} · ${existing.name}: ${res.smas} SMA và ${res.periods} kỳ sao kê.`, `Deleted ${existing.id} · ${existing.name}: ${res.smas} SMA(s) and ${res.periods} statement period(s).`) });
      const next = clients.find((c) => c.id !== existing.id);
      setClientId(next?.id ?? "");
      setSmaChoice(next?.smas[0]?.id ?? "__new__");
      if (!next) setMode("new");
      router.refresh();
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="sma-scope">
        <button className={`ghost-btn ${mode === "existing" ? "active" : ""}`} disabled={clients.length === 0} onClick={() => setMode("existing")}>{L("Chọn hồ sơ đã có", "Existing client")}</button>
        <button className={`ghost-btn ${mode === "new" ? "active" : ""}`} onClick={() => setMode("new")}>{L("+ Tạo Client mới", "+ New client")}</button>
      </div>
      <div className="md-grid">
        <section className="card">
          <div className="card-title">
            <div>
              <h3>{L("1. Hồ sơ khách hàng và tài khoản", "1. Client and account profile")}</h3>
              <div className="source-note">{mode === "new" ? L("Tạo mới: Client ID tự sinh khi lưu.", "New record: Client ID is generated when saved.") : L("Chọn Client đã có rồi sửa trực tiếp các ô bên dưới; chỉ Client ID là không đổi được.", "Pick an existing client and edit the fields below; only the Client ID is fixed.")}</div>
            </div>
          </div>
          <div className="md-form-grid">
            {mode === "existing" && (
              <>
                <div className="md-field"><label className="md-required">{L("Client / tài khoản", "Client / account")}</label>
                  <select value={clientId} onChange={(e) => { setClientId(e.target.value); setSmaChoice(clients.find((c) => c.id === e.target.value)?.smas[0]?.id ?? "__new__"); }}>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.accountNo}</option>)}
                  </select></div>
                <div className="md-field"><label>Client ID</label><input value={existing?.id ?? ""} disabled /></div>
              </>
            )}
            <div className="md-field"><label className="md-required">{L("Tên khách hàng", "Client name")}</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder={L("Nhập tên khách hàng", "Enter client name")} /></div>
            <div className="md-field"><label className="md-required">{L("Công ty chứng khoán", "Broker")}</label><input value={broker} onChange={(e) => setBroker(e.target.value)} placeholder={L("Ví dụ: ACBS", "e.g. ACBS")} /></div>
            <div className="md-field"><label className="md-required">{L("Số tài khoản", "Account number")}</label><input value={accountNo} onChange={(e) => setAccountNo(e.target.value)} placeholder={L("Nhập số tài khoản", "Enter account number")} /></div>
            <div className="md-field"><label>{L("Loại tài khoản", "Account type")}</label><select value={accountType} onChange={(e) => setAccountType(e.target.value)}><option>Margin</option><option>Cash</option></select></div>
            <div className="md-field"><label>{L("Ngày mở", "Opening date")}</label><input type="date" value={joined} onChange={(e) => setJoined(e.target.value)} /></div>
            <div className="md-field"><label>{L("Đơn vị tiền", "Currency")}</label><select value={currency} onChange={(e) => setCurrency(e.target.value)}><option>VND</option><option>USD</option></select></div>
            <div className="md-field"><label className="md-required">{L("Benchmark cấp Client", "Client benchmark")}</label>
              <select value={benchmark} onChange={(e) => setBenchmark(e.target.value)}>{indices.map((i) => <option key={i.code} value={i.code}>{i.label}</option>)}</select></div>
          </div>
          <div className="md-help">{L("Client ID chỉ sinh một lần. Benchmark lưu ở hồ sơ Client, không khai báo lặp ở từng SMA.", "Client ID is generated once. The benchmark is stored at client level, not repeated for each SMA.")}</div>
        </section>

        <section className="card">
          <div className="card-title">
            <div>
              <h3>{L("2. SMA và cổ phiếu thuộc SMA", "2. SMA and its stocks")}</h3>
              <div className="source-note">{L("Chọn cổ phiếu thật sự có trong SMA. Danh sách chỉ lấy từ Stock Master; không có target weight.", "Select the stocks the SMA actually holds. Choices come only from Stock Master; no target weights.")}</div>
            </div>
          </div>
          {mode === "existing" && existing && (
            <div className="sma-scope">
              {existing.smas.map((s) => (
                <button key={s.id} className={`ghost-btn ${smaChoice === s.id ? "active" : ""}`} onClick={() => setSmaChoice(s.id)}>{s.id} · {s.name}</button>
              ))}
              <button className={`ghost-btn ${smaChoice === "__new__" ? "active" : ""}`} onClick={() => setSmaChoice("__new__")}>{L("+ Thêm SMA mới", "+ Add new SMA")}</button>
            </div>
          )}
          <div className="md-form-grid">
            <div className="md-field"><label>SMA ID</label><input value={selectedSma?.id ?? L("Tự sinh khi lưu", "Generated on save")} disabled /></div>
            <div className="md-field"><label className="md-required">{L("Tên SMA", "SMA name")}</label><input value={smaName} onChange={(e) => setSmaName(e.target.value)} placeholder={L("Nhập tên SMA", "Enter SMA name")} /></div>
            <div className="md-field"><label>Strategy</label><select value={strategy} onChange={(e) => setStrategy(e.target.value)}>{STRATEGIES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div className="md-field"><label>{L("Cho phép margin", "Margin permitted")}</label><select value={marginAllowed ? "yes" : "no"} onChange={(e) => setMarginAllowed(e.target.value === "yes")}><option value="yes">{L("Có", "Yes")}</option><option value="no">{L("Không", "No")}</option></select></div>
          </div>
          <div className="id-section">
            <div className="id-section-head"><h4>{L("Chọn mã cổ phiếu đang có trong SMA", "Select stocks currently held in the SMA")}</h4></div>
            <StockPicker L={L} stocks={stocks} selected={pos.selected} onToggle={pos.toggle} searchId="initSearch" />
            <div className="id-note">{L("Tick mã sẽ mở dòng nhập số lượng và giá ngày chốt. Giá trị thị trường = số lượng × giá. Không nhập giá vốn.", "Selecting a ticker opens quantity and closing-price inputs. Market value = quantity × price. No cost basis is entered.")}</div>
          </div>
          <div className="id-section">
            <div className="id-section-head"><h4>{L("Vị thế mở đầu của SMA", "Opening SMA holdings")}</h4><span className="meta">{L("Chỉ hiện các mã đã chọn", "Only selected tickers are shown")}</span></div>
            <PositionTable L={L} rows={pos.rows} onChange={pos.patch} priceLabel={L("Giá tại ngày chốt", "Price at cut-off")} />
          </div>
        </section>
      </div>
      <div className="md-footer">
        <span className="meta">{L("Client mới: lưu hồ sơ trước, sau đó nạp snapshot mở đầu trong Cập nhật sao kê tháng.", "New client: save the profile first, then enter the opening snapshot under Monthly statement update.")}</span>
        <div className="actions">
          {mode === "existing" && existing && (
            <DangerButton
              L={L}
              busy={saving}
              label={L("Xoá khách hàng", "Delete client")}
              warning={L(`Xoá ${existing.id} · ${existing.name} cùng ${existing.smas.length} SMA, toàn bộ kỳ sao kê và báo cáo PDF. Không hoàn tác được.`, `Deletes ${existing.id} · ${existing.name} with ${existing.smas.length} SMA(s), every statement period and uploaded PDF reports. This cannot be undone.`)}
              onConfirm={removeClient}
            />
          )}
          <button className="primary-btn" disabled={saving} onClick={save}>{saving ? L("Đang lưu…", "Saving…") : mode === "new" ? L("Lưu Client / SMA", "Save Client / SMA") : L("Lưu thay đổi", "Save changes")}</button>
        </div>
      </div>
      {saved && <SaveSuccessDialog L={L} message={saved.message} onDone={onDone}
        onStatement={saved.smaId ? () => onStatement(saved.smaId!) : undefined} />}
      {status && <div className={`md-status ${status.ok ? "success" : ""}`}>{status.text}</div>}
    </>
  );
}


// ---------- Luồng 2: cập nhật sao kê tháng ----------

function MonthlyForm({
  L,
  lang,
  clients,
  stocks,
  histories,
  initialSmaId = "",
}: {
  L: (vi: string, en: string) => string;
  initialSmaId?: string;
  lang: Lang;
  clients: ClientRecord[];
  stocks: StockOption[];
  histories: Record<string, HistoryRow[]>;
}) {
  const router = useRouter();
  const options = clients.flatMap((c) => c.smas.map((s) => ({ client: c, sma: s, label: `${c.name} · ${s.name} · ${c.accountNo}` })));
  const [lookup, setLookup] = useState("");
  const [scope, setScope] = useState(initialSmaId); // SMA ID đã chọn
  const [formOpen, setFormOpen] = useState(!!initialSmaId);
  const chosen = options.find((o) => o.sma.id === scope);

  const [asOf, setAsOf] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).toISOString().slice(0, 10);
  });
  const [statementName, setStatementName] = useState("");
  const [cash, setCash] = useState("");
  const [margin, setMargin] = useState("");
  const [beginningNav, setBeginningNav] = useState("");
  const pos = usePositions();
  const [flows, setFlows] = useState<FlowRow[]>([]);
  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string>("");
  const [periodSaved, setPeriodSaved] = useState(false);
  const [contextReady, setContextReady] = useState("");
  const [reload, setReload] = useState(0);

  const shown = options.filter((o) => o.label.toLowerCase().includes(lookup.toLowerCase()) || o.client.id.toLowerCase().includes(lookup.toLowerCase()));

  // Nạp dữ liệu điền sẵn khi đổi SMA hoặc ngày báo cáo
  useEffect(() => {
    if (!scope || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) return;
    let cancelled = false;
    setContextReady("");
    setPeriodSaved(false);
    fetch(`/api/smas/${scope}/statement?asOf=${asOf}`)
      .then((r) => r.json())
      .then((ctx: StatementContext & { error?: string }) => {
        if (cancelled) return;
        if (ctx.error) throw new Error(ctx.error);
        const rowsOf = (list: Array<{ symbol: string; quantity: number | null; price: number | null; marketValue?: number }>): PosRow[] =>
          list.map((p) => ({ symbol: p.symbol, quantity: p.quantity === null ? "" : String(p.quantity), price: p.price === null ? "" : String(p.price), marketValue: p.marketValue }));
        setPeriodSaved(!!ctx.period);
        if (ctx.period) {
          setNote(L("Đã có snapshot cho kỳ này; lưu sẽ ghi đè.", "A snapshot already exists for this period; saving will overwrite it."));
          setStatementName(ctx.period.statementName ?? "");
          setCash(String(ctx.period.cash));
          setMargin(String(ctx.period.margin));
          setBeginningNav(String(ctx.period.beginningNav));
          pos.setRows(rowsOf(ctx.period.positions));
          setFlows(ctx.period.flows.map((f) => ({ date: f.date, type: f.type, amount: String(f.amount) })));
          setTrades(ctx.period.trades.map((t) => ({ date: t.date, symbol: t.symbol, side: t.side as TradeRow["side"], quantity: String(t.quantity), price: String(t.price) })));
        } else {
          setNote(ctx.previous ? L(`NAV đầu kỳ lấy từ NAV cuối kỳ ${ctx.previous.asOf}.`, `Beginning NAV taken from the ${ctx.previous.asOf} ending NAV.`) : L("Kỳ đầu tiên: NAV đầu kỳ có thể bằng 0 nếu nhập đủ dòng vốn góp/rút.", "First period: beginning NAV may be 0 if all contributions / withdrawals are entered."));
          setStatementName("");
          setCash("");
          setMargin("");
          setBeginningNav(ctx.previous ? String(ctx.previous.nav) : "0");
          pos.setRows(rowsOf(ctx.previous ? ctx.previous.positions : ctx.openingPositions.length ? ctx.openingPositions : ctx.tickers.map((symbol) => ({ symbol, quantity: null, price: null }))));
          setFlows([]);
          setTrades([]);
        }
        setContextReady(`${scope}|${asOf}`);
      }).catch((error: Error) => { if (!cancelled) setStatus({ ok: false, text: error.message }); });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, asOf, reload]);

  const totals = useMemo(() => {
    const positions = pos.rows.map((r) => ({ marketValue: positionValue(r) }));
    const t = accountTotals(n(cash), n(margin), positions);
    const flowList: Flow[] = flows.filter((f) => f.date && n(f.amount) > 0).map((f) => ({ date: f.date, type: f.type, amount: n(f.amount) }));
    const ret = /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? modifiedDietz(n(beginningNav), t.nav, flowList, asOf) : null;
    return { ...t, ret };
  }, [pos.rows, cash, margin, beginningNav, flows, asOf]);

  async function save() {
    if (saving || contextReady !== `${scope}|${asOf}`) return;
    setSaving(true);
    setStatus(null);
    try {
      const res = await send<{ aum: number; nav: number; ret: number | null }>(`/api/smas/${scope}/statement`, "PUT", {
        asOf,
        statementName,
        cash: n(cash),
        margin: n(margin),
        beginningNav: n(beginningNav),
        positions: pos.rows.map((r) => ({ symbol: r.symbol, quantity: r.quantity === "" ? null : n(r.quantity), price: r.price === "" ? null : n(r.price), marketValue: r.marketValue })),
        flows: flows.map((f) => ({ date: f.date, type: f.type, amount: n(f.amount) })),
        trades: trades.map((t) => ({ date: t.date, symbol: t.symbol, side: t.side, quantity: n(t.quantity), price: n(t.price) })),
      });
      setStatus({ ok: true, text: L(`Đã ghi nhận ${asOf}: AUM ${vnd(res.aum)}, NAV ${vnd(res.nav)}, return tháng ${res.ret === null ? "—" : `${(res.ret * 100).toFixed(2)}%`}. Đang mở Danh mục / SMA.`, `Recorded ${asOf}: AUM ${vnd(res.aum)}, NAV ${vnd(res.nav)}, monthly return ${res.ret === null ? "—" : `${(res.ret * 100).toFixed(2)}%`}. Opening Portfolio / SMA.`) });
      router.push(`/portfolio?client=${chosen?.client.id}&sma=${scope}`);
      router.refresh();
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).message });
      setSaving(false);
    }
  }

  async function removePeriod() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await send<{ remaining: number }>(`/api/smas/${scope}/statement?asOf=${asOf}`, "DELETE");
      setStatus({ ok: true, text: L(`Đã xoá kỳ ${asOf}. SMA còn ${res.remaining} kỳ.`, `Deleted the ${asOf} period. ${res.remaining} period(s) left on this SMA.`) });
      setReload((x) => x + 1);
      router.refresh();
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const defaultDate = `${asOf.slice(0, 7)}-15`;
  const symbolsForTrade = stocks.map((s) => s.symbol);

  return (
    <>
      <section className="card">
        <div className="card-title">
          <div>
            <h3>{L("Chọn khách hàng trước khi nhập", "Pick a client before entering data")}</h3>
            <div className="source-note">{L("Tìm theo tên, Client ID hoặc số tài khoản. Lịch sử cũ vẫn xem được; form bên dưới dùng để nhập kỳ sao kê mới.", "Search by name, client ID or account number. Past history stays visible; the form below enters a new statement period.")}</div>
          </div>
          <span className="badge">{L("Bước 1 / 2", "Step 1 / 2")}</span>
        </div>
        <div className="md-form-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div className="md-field"><label>{L("Tìm khách hàng", "Find client")}</label><input type="search" value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder={L("Nhập tên, ID hoặc số tài khoản…", "Enter name, ID or account number…")} /></div>
          <div className="md-field"><label className="md-required">Client / SMA</label>
            <select value={scope} onChange={(e) => { setScope(e.target.value); setFormOpen(false); setStatus(null); }}>
              <option value="">{L("Chọn Client / SMA...", "Select Client / SMA...")}</option>
              {shown.map((o) => <option key={o.sma.id} value={o.sma.id}>{o.label}</option>)}
            </select></div>
        </div>
        {chosen && (
          <div className="id-section">
            <div className="id-section-head"><h4>{L("Lịch sử Client theo tháng", "Client monthly history")}</h4><span className="meta">{(histories[scope] ?? []).length} {L("kỳ · đơn vị tỷ VND", "periods · VND bn")}</span></div>
            <HistoryTable lang={lang} rows={histories[scope] ?? []} />
            <div className="id-note">{L("Chuỗi cũ hiển thị để đối chiếu. Khi lưu kỳ mới, snapshot được nối thêm vào bên phải timeline và cập nhật Danh mục / SMA.", "The existing series is shown for reference. Saving a new period appends it to the right of the timeline and updates Portfolio / SMA.")}</div>
            {!formOpen && <button className="ghost-btn" onClick={() => setFormOpen(true)}>{L("Mở form cập nhật sao kê ↓", "Open statement form ↓")}</button>}
          </div>
        )}
      </section>

      {chosen && formOpen && (
        <section className="card">
          {chosen.client.currency !== "VND" && <div className="md-status" role="alert">{L("Sao kê hiện hỗ trợ VND. Tài khoản ngoại tệ cần quy đổi trước khi nhập để tránh cộng sai đơn vị tiền.", "Statements currently support VND. Convert foreign-currency accounts before entering figures.")}</div>}
          <div className="card-title">
            <div>
              <h3>{L("Cập nhật số liệu từ sao kê tháng", "Update from the monthly statement")}</h3>
              <div className="source-note">{L("Cơ cấu tài khoản, vị thế cuối kỳ, dòng vốn ngoài và giao dịch chứng khoán được nhập trong một lần lưu.", "Account balances, ending holdings, external flows and security trades are saved together.")}</div>
            </div>
            <span className="badge">{L("Bước 2 / 2", "Step 2 / 2")}</span>
          </div>
          <div className="md-form-grid">
            <div className="md-field"><label>{L("Client / SMA đã chọn", "Selected Client / SMA")}</label><div className="selected-client-display">{chosen.label}</div></div>
            <div className="md-field"><label className="md-required">{L("Kỳ báo cáo đến", "Statement date")}</label><input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></div>
            <div className="md-field"><label>{L("Tên file sao kê", "Statement file")}</label><input value={statementName} onChange={(e) => setStatementName(e.target.value)} placeholder="SaoKeThang-09-2026.pdf" /></div>
          </div>
          {note && <div className="id-note">{note}</div>}

          <div className="id-section">
            <div className="id-section-head"><h4>A. {L("Cơ cấu tài khoản", "Account balances")}</h4><span className="meta">VND</span></div>
            <div className="md-form-grid">
              <div className="md-field"><label>{L("Cash đưa vào AUM (số dư tiền + tiền bán chờ về)", "Cash included in AUM (balance + unsettled sales)")}</label><input type="number" min="0" step="1" value={cash} onChange={(e) => setCash(e.target.value)} /><span className="hint">{L("Một trường tổng hợp; không nhập lặp.", "One combined field; do not enter twice.")}</span></div>
              <div className="md-field"><label className="md-required">Margin principal</label><input type="number" min="0" step="1" value={margin} onChange={(e) => setMargin(e.target.value)} /></div>
              <div className="md-field"><label>{L("NAV đầu kỳ", "Beginning NAV")}</label><input type="number" min="0" step="1" value={beginningNav} onChange={(e) => setBeginningNav(e.target.value)} /><span className="hint">{L("Lấy NAV cuối kỳ trước. Kỳ đầu có thể bằng 0 nếu nhập đủ dòng vốn.", "Prior month-end NAV. May be 0 in the first period if all flows are entered.")}</span></div>
            </div>
            <div className="id-derived">
              <div>{L("Giá trị cổ phiếu", "Equity value")}<b>{bn(lang, totals.equity)}</b></div>
              <div>AUM<b>{bn(lang, totals.aum)}</b></div>
              <div>NAV<b>{bn(lang, totals.nav)}</b></div>
              <div>{L("Return tháng (Modified Dietz)", "Monthly return (Modified Dietz)")}<b>{pct(lang, totals.ret)}</b></div>
            </div>
          </div>

          <div className="id-section">
            <div className="id-section-head"><h4>B. {L("Vị thế cuối kỳ", "Ending holdings")}</h4></div>
            <StockPicker L={L} stocks={stocks} selected={pos.selected} onToggle={pos.toggle} searchId="monthlySearch" />
            <div className="id-note">{L("Tick mã để thêm dòng số lượng và giá chốt. Mã ngoài Stock Master không được đưa lên Dashboard.", "Tick a ticker to add quantity and closing price. Tickers outside Stock Master cannot be published to the dashboard.")}</div>
            <PositionTable L={L} rows={pos.rows} onChange={pos.patch} onRemove={(s) => pos.toggle(s, false)} priceLabel={L("Giá cuối kỳ", "Closing price")} />
          </div>

          <div className="id-section">
            <div className="id-section-head"><h4>C. {L("Góp vốn / rút vốn trong kỳ", "Contributions / withdrawals")}</h4><button className="ghost-btn" onClick={() => setFlows((f) => [...f, { date: defaultDate, type: "Contribution", amount: "" }])}>{L("+ Thêm dòng", "+ Add row")}</button></div>
            <div className="id-note">{L("Chỉ nhập góp vốn hoặc rút vốn của khách. Giao dịch cổ phiếu, cổ tức, phí, lãi và trả nợ margin không phải góp/rút vốn. Cash cuối kỳ nhập riêng ở mục A.", "Enter client contributions / withdrawals only. Trades, dividends, fees, interest and margin repayments are not external flows. Ending cash is entered in section A.")}</div>
            <div className="master-table-wrap">
              <table className="master-table md-table">
                <thead><tr><th>{L("Ngày", "Date")}</th><th>{L("Loại", "Type")}</th><th className="num">{L("Số tiền (VND)", "Amount (VND)")}</th><th /></tr></thead>
                <tbody>
                  {flows.length === 0 && <tr><td colSpan={4} className="blank">{L("Kỳ này chưa có góp/rút vốn.", "No contributions / withdrawals in this period.")}</td></tr>}
                  {flows.map((f, i) => (
                    <tr key={i}>
                      <td><input type="date" value={f.date} onChange={(e) => setFlows((cur) => cur.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} /></td>
                      <td><select value={f.type} onChange={(e) => setFlows((cur) => cur.map((x, j) => (j === i ? { ...x, type: e.target.value as FlowRow["type"] } : x)))}><option value="Contribution">{L("Góp vốn", "Contribution")}</option><option value="Withdrawal">{L("Rút vốn", "Withdrawal")}</option></select></td>
                      <td className="num"><input type="number" min="0" step="1" value={f.amount} onChange={(e) => setFlows((cur) => cur.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} /></td>
                      <td><DangerButton L={L} className="ghost-btn" label={L("Xoá", "Remove")}
                        warning={L(`Xoá dòng ${f.type === "Contribution" ? "góp vốn" : "rút vốn"} ngày ${f.date} khỏi biểu mẫu. Thay đổi được ghi nhận khi bạn lưu kỳ sao kê.`, `Remove the ${f.type.toLowerCase()} dated ${f.date} from the form. Changes take effect when you save the statement.`)}
                        onConfirm={() => setFlows((cur) => cur.filter((_, j) => j !== i))} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="id-section">
            <div className="id-section-head"><h4>D. {L("Giao dịch chứng khoán trong kỳ", "Security transactions")}</h4><button className="ghost-btn" onClick={() => setTrades((t) => [...t, { date: defaultDate, symbol: symbolsForTrade[0] ?? "", side: "MUA", quantity: "", price: "" }])}>{L("+ Thêm giao dịch", "+ Add transaction")}</button></div>
            <div className="id-note">{L("Nhập lệnh mua/bán theo ngày khớp. Tiền bán thực nhận nằm trong sao kê tiền, không nhập ở đây.", "Enter buy/sell orders by fill date. Actual sale proceeds appear in the cash statement and are not entered here.")}</div>
            <div className="master-table-wrap">
              <table className="master-table md-table">
                <thead><tr><th>{L("Ngày", "Date")}</th><th>{L("Mã", "Ticker")}</th><th>{L("Loại", "Side")}</th><th className="num">{L("Số lượng", "Quantity")}</th><th className="num">{L("Giá", "Price")}</th><th className="num">{L("Giá trị khớp", "Execution value")}</th><th /></tr></thead>
                <tbody>
                  {trades.length === 0 && <tr><td colSpan={7} className="blank">{L("Chưa có giao dịch nào trong kỳ.", "No transactions in this period.")}</td></tr>}
                  {trades.map((t, i) => {
                    const patch = (p: Partial<TradeRow>) => setTrades((cur) => cur.map((x, j) => (j === i ? { ...x, ...p } : x)));
                    return (
                      <tr key={i}>
                        <td><input type="date" value={t.date} onChange={(e) => patch({ date: e.target.value })} /></td>
                        <td><select value={t.symbol} onChange={(e) => patch({ symbol: e.target.value })}>{symbolsForTrade.map((s) => <option key={s}>{s}</option>)}</select></td>
                        <td><select value={t.side} onChange={(e) => patch({ side: e.target.value as TradeRow["side"] })}><option>MUA</option><option>BÁN</option><option>QUYỀN</option></select></td>
                        <td className="num"><input type="number" min="0" step="1" value={t.quantity} onChange={(e) => patch({ quantity: e.target.value })} /></td>
                        <td className="num"><input type="number" min="0" step="1" value={t.price} onChange={(e) => patch({ price: e.target.value })} /></td>
                        <td className="num">{vnd(n(t.quantity) * n(t.price))}</td>
                        <td><DangerButton L={L} className="ghost-btn" label={L("Xoá", "Remove")}
                          warning={L(`Xoá giao dịch ${t.side} ${t.symbol} ngày ${t.date} khỏi biểu mẫu. Thay đổi được ghi nhận khi bạn lưu kỳ sao kê.`, `Remove the ${t.side} ${t.symbol} transaction dated ${t.date} from the form. Changes take effect when you save the statement.`)}
                          onConfirm={() => setTrades((cur) => cur.filter((_, j) => j !== i))} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="id-section">
            <div className="id-section-head"><h4>E. {L("Kiểm tra trước khi cập nhật Dashboard", "Checks before updating the dashboard")}</h4><span className="meta">{L("AUM/NAV/return tự tính", "AUM/NAV/return calculated")}</span></div>
            <div className="md-help">{L("AUM = Cash + giá trị thị trường cổ phiếu. NAV = AUM − Margin principal. Return tháng = Modified Dietz từ NAV đầu/cuối kỳ và góp/rút vốn theo ngày. Benchmark lấy theo hồ sơ Client từ dữ liệu crawl; chưa có dữ liệu thì không tự điền. Risk tính từ lợi suất tháng; VaR theo kỳ 1 tháng, Sharpe dùng Rf giả định có thể chỉnh ở Danh mục / SMA. VaR 1 ngày cần chuỗi NAV ngày.", "AUM = Cash + equity market value. NAV = AUM − margin principal. Monthly return = Modified Dietz with beginning/ending NAV and dated flows. The benchmark follows the client profile from crawled data; missing data is never filled. Risk uses monthly returns: monthly VaR and Sharpe with an editable assumed Rf in Portfolio / SMA. One-day VaR requires daily NAV.")}</div>
          </div>

          <div className="md-footer">
            <span className="meta">{L("Luồng hiện tại: PDF sao kê → đối chiếu Excel Tracking → nhập INPUT DATA.", "Current flow: broker PDF → reconcile with Excel Tracking → enter INPUT DATA.")}</span>
            <div className="actions">
              {periodSaved && (
                <DangerButton
                  L={L}
                  busy={saving}
                  label={L("Xoá kỳ này", "Delete this period")}
                  warning={L(`Xoá snapshot ${asOf} cùng vị thế, góp/rút vốn và giao dịch của kỳ. Không hoàn tác được.`, `Deletes the ${asOf} snapshot with its holdings, flows and trades. This cannot be undone.`)}
                  onConfirm={removePeriod}
                />
              )}
              <button className="primary-btn" disabled={saving || chosen.client.currency !== "VND" || contextReady !== `${scope}|${asOf}`} onClick={save}>{saving ? L("Đang lưu…", "Saving…") : L("Lưu kỳ và xem Danh mục / SMA", "Save period and open Portfolio / SMA")}</button>
            </div>
          </div>
          {status && <div className={`md-status ${status.ok ? "success" : ""}`}>{status.text}</div>}
        </section>
      )}
    </>
  );
}
