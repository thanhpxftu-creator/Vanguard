"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { StockRecord } from "@/lib/stocks";
import { FORECAST_FIELDS, type StockMetadataInput } from "@/lib/stock-metadata";
import type { Lang } from "@/lib/i18n";

export function StockEditDialog({ stock, stocks, lang, onClose }: {
  stock: StockRecord; stocks: StockRecord[]; lang: Lang; onClose: () => void;
}) {
  const L = (vi: string, en: string) => lang === "vi" ? vi : en;
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [form, setForm] = useState<StockMetadataInput>({
    forecasts: Object.fromEntries(FORECAST_FIELDS.map(f => { const value = stock[f.key]; return [f.key, typeof value === "number" ? value : null]; })),
    sortOrder: Number(stock["No."]), symbol: String(stock.Stock), industry: stock.Industry as string | null,
    pm2510: !!stock["PM 25.10"], strategy1: !!stock["Strategy 1"], strategy2: !!stock["Strategy 2"], strategy3: !!stock["Strategy 3"],
    categorize: stock.Categorize as string | null, materialization: stock.Materialization as string | null,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    element?.showModal(); document.body.style.overflow = "hidden";
    return () => { element?.close(); document.body.style.overflow = overflow; };
  }, []);
  const patch = (value: Partial<StockMetadataInput>) => { setError(""); setForm(current => ({ ...current, ...value })); };
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/stocks/${encodeURIComponent(String(stock.Stock))}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? L("Không lưu được cổ phiếu", "Could not save stock"));
      setForm(current => ({ ...current, symbol: data.record.Stock }));
      setSaved(true); router.refresh();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  }
  const suggestions = (field: string) => [...new Set(stocks.map(s => s[field]).filter((v): v is string => typeof v === "string" && v !== ""))].sort();
  return (
    <dialog ref={dialog} className="save-success-dialog stock-edit-dialog" aria-labelledby={`${id}-title`}
      onCancel={event => { event.preventDefault(); if (!saving) onClose(); }}>
      {saved ? <div className="stock-edit-success" role="status">
        <div className="save-success-icon" aria-hidden="true">✓</div>
        <h2 id={`${id}-title`}>{L("Lưu thành công!", "Saved successfully!")}</h2>
        <p>{L(`Đã cập nhật thông tin cổ phiếu ${form.symbol}.`, `Updated ${form.symbol} stock information.`)}</p>
        <div className="save-success-actions"><button className="primary-btn" onClick={onClose}>{L("Hoàn tất", "Done")}</button></div>
      </div> : <form onSubmit={save}>
        <h2 id={`${id}-title`}>{L("Sửa thông tin cổ phiếu", "Edit stock information")} · {String(stock.Stock)}</h2>
        <p>{String(stock["Company name"])}</p>
        <fieldset disabled={saving} className="stock-edit-fields">
          <div className="stock-edit-grid">
            <label htmlFor={`${id}-order`}>{L("STT (No.)", "No.")}<input id={`${id}-order`} type="number" min="1" max="2147483647" step="1" required value={form.sortOrder || ""} onChange={e => patch({ sortOrder: Number(e.target.value) })} /></label>
            <label htmlFor={`${id}-symbol`}>{L("Mã cổ phiếu (Stock)", "Stock")}<input id={`${id}-symbol`} required maxLength={10} pattern="[A-Za-z][A-Za-z0-9]{1,9}" value={form.symbol} onChange={e => patch({ symbol: e.target.value.toUpperCase() })} /></label>
            {([
              ["industry", "Industry", L("Ngành (Industry)", "Industry")],
              ["categorize", "Categorize", L("Phân loại (Categorize)", "Categorize")],
              ["materialization", "Materialization", L("Thời gian hiện thực hoá (Materialization)", "Materialization")],
            ] as const).map(([key, field, label]) => <label key={key} htmlFor={`${id}-${key}`} className={key === "materialization" ? "stock-edit-wide" : ""}>
              {label}<input id={`${id}-${key}`} list={`${id}-${key}-options`} maxLength={160} value={form[key] ?? ""} onChange={e => patch({ [key]: e.target.value })} />
              <datalist id={`${id}-${key}-options`}>{suggestions(field).map(v => <option key={v} value={v} />)}</datalist>
            </label>)}
          </div>
          <div className="stock-edit-flags">
            {([["pm2510", "PM 25.10"], ["strategy1", "Strategy 1"], ["strategy2", "Strategy 2"], ["strategy3", "Strategy 3"]] as const).map(([key, label]) =>
              <label key={key}><input type="checkbox" checked={form[key]} onChange={e => patch({ [key]: e.target.checked })} />{label}</label>)}
          </div>
          <h3>{L("Dữ liệu dự phóng (Forecast)", "Forecast data")}</h3>
          <p>{L("Giá, DPS, EPS: VND/cổ phiếu; doanh thu, LNST: VND; ROA, ROE: %. Để trống để xoá giá trị.", "Price, DPS, EPS: VND/share; revenue, NPAT: VND; ROA, ROE: %. Leave blank to clear a value.")}</p>
          <div className="stock-edit-grid">
            {FORECAST_FIELDS.map((field, index) => {
              const value = form.forecasts?.[field.key];
              return <label key={field.key} htmlFor={`${id}-forecast-${index}`}>
                {lang === "vi" ? field.vi : field.en}{field.percent ? " (%)" : ""}
                <input id={`${id}-forecast-${index}`} type="number" step="any"
                  value={value == null ? "" : Number((value * (field.percent ? 100 : 1)).toPrecision(15))}
                  onChange={e => patch({ forecasts: { ...form.forecasts, [field.key]: e.target.value === "" ? null : Number(e.target.value) / (field.percent ? 100 : 1) } })} />
              </label>;
            })}
          </div>
        </fieldset>
        <p className="stock-edit-note">{L("Tick để đánh dấu x; bỏ tick để trống. Bạn có thể chọn gợi ý hoặc nhập phân loại riêng.", "Check to mark x; uncheck to leave blank. Choose a suggestion or enter your own classification.")}</p>
        {form.symbol.trim().toUpperCase() !== stock.Stock && <p className="stock-edit-rename" role="note">{L("Đổi mã sẽ cập nhật cả lịch sử giá, dữ liệu tài chính và danh mục liên quan. Chỉ dùng khi sửa mã của cùng một cổ phiếu.", "Changing the ticker also updates linked price history, financial data and portfolios. Use only to correct the ticker for the same stock.")}</p>}
        {error && <div className="md-status" role="alert">{error}</div>}
        <div className="save-success-actions">
          <button className="ghost-btn" type="button" disabled={saving} onClick={onClose}>{L("Huỷ", "Cancel")}</button>
          <button className="primary-btn" type="submit" disabled={saving}>{saving ? L("Đang lưu…", "Saving…") : L("Lưu thay đổi", "Save changes")}</button>
        </div>
      </form>}
    </dialog>
  );
}
