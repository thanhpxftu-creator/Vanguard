"use client";

import { useEffect, useMemo, useState } from "react";
import { InfoButton } from "../InfoButton";
import { LineChart } from "../charts/LineChart";
import { STOCK_COLUMN_GROUPS, type StockColumn } from "@/lib/data/stock-columns";
import { formatByFmt, num, pct, price } from "@/lib/format";
import { localizeField } from "@/lib/labels";
import { makeT } from "@/lib/i18n/messages";
import { useShell } from "./context";
import type { StockRecord } from "@/lib/stocks";

type Detail = {
  record: StockRecord;
  history: Array<{ trade_date: string; close: number; volume: number | null }>;
};

const SKIP_GROUPS = new Set(["identity", "qualitative"]);
const TEXT_FIELDS = new Set(["Investment thesis", "Risk Assessment & Mitigation", "Other Investment Notes"]);

// Ngăn kéo hồ sơ cổ phiếu: KPI, biểu đồ giá/định giá theo ngày và các nhóm chỉ số
export function StockDrawer({ symbol, onClose }: { symbol: string | null; onClose: () => void }) {
  const { lang } = useShell();
  const t = makeT(lang);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setDetail(null);
    fetch(`/api/stocks/${encodeURIComponent(symbol)}`)
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? "Không tải được thông tin cổ phiếu / Could not load stock information");
        return data;
      })
      .then((d: Detail) => {
        if (!cancelled) setDetail(d);
      })
      .catch(err => { if (!cancelled) setError((err as Error).message); })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const chart = useMemo(() => {
    if (!detail) return null;
    return {
      labels: detail.history.map((h) => h.trade_date.slice(5)),
      price: detail.history.map((h) => h.close),
      volume: detail.history.map((h) => h.volume),
    };
  }, [detail]);

  if (!symbol) return null;
  const r = detail?.record;
  const str = (k: string) => (r && typeof r[k] === "string" ? (r[k] as string) : null);

  return (
    <div className="drawer-overlay open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer">
        {error ? <div role="alert"><p>{error}</p><button className="close-btn" onClick={onClose}>×</button></div> : loading || !r ? (
          <p>…</p>
        ) : (
          <>
            <div className="drawer-top">
              <div>
                <h2>{r.Stock as string}</h2>
                <div className="company">
                  {str("Company name")} · {localizeField("Industry", r.Industry, lang)}
                </div>
                <div className="stock-tags" style={{ marginTop: 7 }}>
                  <span className="category-chip">{localizeField("Categorize", r.Categorize, lang)}</span>
                  {r.Materialization && (
                    <span className="category-chip" style={{ background: "var(--surface-2)", color: "var(--text-2)" }}>
                      {localizeField("Materialization", r.Materialization, lang)}
                    </span>
                  )}
                </div>
              </div>
              <button className="close-btn" onClick={onClose}>×</button>
            </div>

            <div className="drawer-kpis">
              <div className="kpi"><div className="label">{lang === "vi" ? "Giá hiện tại" : "Current price"}</div><div className="value">{price(lang, r["Current price"] as number)}</div></div>
              <div className="kpi"><div className="label">{lang === "vi" ? "Giá mục tiêu" : "Target price"}</div><div className="value">{price(lang, r["Target price"] as number)}</div></div>
              <div className="kpi"><div className="label">{lang === "vi" ? "Biên an toàn" : "Margin of safety"}</div><div className="value">{pct(lang, r.__MOS__ as number)}</div></div>
              <div className="kpi"><div className="label">{lang === "vi" ? "Lợi suất kỳ vọng" : "Total expected return"}</div><div className="value">{pct(lang, r["Total expected return"] as number)}</div></div>
            </div>

            {chart && (
              <>
                <div className="card" style={{ marginTop: 14 }}>
                  <div className="card-title"><h3>{t("drawerPriceHistory")}</h3></div>
                  <LineChart labels={chart.labels} datasets={[{ label: symbol, data: chart.price, color: "--blue" }]} height={200} yFormat={(v) => price(lang, v)} />
                </div>
                <div className="card">
                  <div className="card-title"><h3>{t("drawerVolumeHistory")}</h3></div>
                  <LineChart
                    labels={chart.labels}
                    datasets={[{ label: lang === "vi" ? "Khối lượng" : "Volume", data: chart.volume, color: "--green" }]}
                    height={200}
                    yFormat={(v) => num(lang, v / 1e6, 1) + "M"}
                  />
                </div>
              </>
            )}

            {STOCK_COLUMN_GROUPS.filter((g) => !SKIP_GROUPS.has(g.id)).map((g) => (
              <section className="drawer-section" key={g.id}>
                <div className="section-head"><h3>{lang === "vi" ? g.vi : g.en}</h3></div>
                <div className="info-grid">
                  {g.cols.filter((c) => !TEXT_FIELDS.has(c.key) && c.key !== "Stock").map((c: StockColumn) => (
                    <div className="info-row" key={c.key}>
                      <span>{lang === "vi" ? c.vi : c.en} <InfoButton metricKey={c.key} /></span>
                      <b>{c.key === "Industry" || c.key === "Categorize" || c.key === "Materialization" ? localizeField(c.key, r[c.key], lang) : formatByFmt(lang, c.fmt, r[c.key])}</b>
                    </div>
                  ))}
                </div>
              </section>
            ))}

            <section className="drawer-section">
              <div className="section-head"><h3>{t("drawerQualitative")}</h3></div>
              {lang === "en" && (
                <div className="source-language-note"><b>Source-language fidelity:</b> {t("drawerSourceNote")}</div>
              )}
              {(["Investment thesis", "Risk Assessment & Mitigation", "Other Investment Notes"] as const).map((k) => (
                <div className="note-box" key={k}>
                  <div className="note-label">{k}</div>
                  <div className="note-text">
                    {lang === "en" ? t("drawerQualitativeEn") : (str(k) ?? "—")}
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
