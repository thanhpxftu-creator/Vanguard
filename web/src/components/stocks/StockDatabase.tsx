"use client";

import { useMemo, useState } from "react";
import { StockEditDialog } from "./StockEditDialog";
import { InfoButton } from "../InfoButton";
import { STOCK_COLUMN_GROUPS } from "@/lib/data/stock-columns";
import { makeT } from "@/lib/i18n/messages";
import { formatByFmt } from "@/lib/format";
import { localizeField } from "@/lib/labels";
import { useShell } from "../shell/context";
import type { Lang } from "@/lib/i18n";
import type { StockRecord } from "@/lib/stocks";

const VALUATION_METRICS = ["P/E (5Y Median)", "P/B (5Y Median)", "EV/EBITDA \n(5Y Median)"] as const;
const MOS_KEY = "__MOS__";

type Op = "all" | ">=" | "<=" | "between";

function inRange(v: unknown, op: Op, a: number | null, b: number | null, scale = 1): boolean {
  if (op === "all") return true;
  if (typeof v !== "number") return false;
  const x = v * scale;
  if (op === ">=") return a === null || x >= a;
  if (op === "<=") return a === null || x <= a;
  return (a === null || x >= a) && (b === null || x <= b);
}

function parseNum(s: string): number | null {
  if (s.trim() === "") return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function OpSelect({ value, onChange, lang }: { value: Op; onChange: (v: Op) => void; lang: Lang }) {
  return (
    <select className="operator" value={value} onChange={(e) => onChange(e.target.value as Op)}>
      <option value="all">{lang === "vi" ? "Tất cả" : "All"}</option>
      <option value=">=">{"≥"}</option>
      <option value="<=">{"≤"}</option>
      <option value="between">{lang === "vi" ? "Khoảng" : "Between"}</option>
    </select>
  );
}

// Bảng cơ sở dữ liệu cổ phiếu: bộ lọc, ẩn/hiện nhóm cột, 9 nhóm chỉ số như mockup
export function StockDatabase({ lang, stocks }: { lang: Lang; stocks: StockRecord[] }) {
  const [editing, setEditing] = useState<StockRecord | null>(null);
  const t = makeT(lang);
  const { openStock } = useShell();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("");
  const [valMetric, setValMetric] = useState<(typeof VALUATION_METRICS)[number]>("P/E (5Y Median)");
  const [valOp, setValOp] = useState<Op>("all");
  const [val1, setVal1] = useState("");
  const [val2, setVal2] = useState("");
  const [mosOp, setMosOp] = useState<Op>("all");
  const [mos1, setMos1] = useState("");
  const [mos2, setMos2] = useState("");
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const industries = useMemo(
    () => [...new Set(stocks.map((s) => s.Industry as string).filter(Boolean))].sort(),
    [stocks],
  );

  const rows = useMemo(() => {
    const q = search.trim().toUpperCase();
    return stocks.filter((s) => {
      if (q && !`${s.Stock} ${s["Company name"]}`.toUpperCase().includes(q)) return false;
      if (industry && s.Industry !== industry) return false;
      if (!inRange(s[valMetric], valOp, parseNum(val1), parseNum(val2))) return false;
      if (!inRange(s[MOS_KEY], mosOp, parseNum(mos1), parseNum(mos2), 100)) return false;
      return true;
    });
  }, [stocks, search, industry, valMetric, valOp, val1, val2, mosOp, mos1, mos2]);

  const groups = STOCK_COLUMN_GROUPS.filter((g) => !hidden.has(g.id));

  function reset() {
    setSearch("");
    setIndustry("");
    setValOp("all");
    setVal1("");
    setVal2("");
    setMosOp("all");
    setMos1("");
    setMos2("");
  }

  function toggleGroup(id: string) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <h2>{t("stocksTitle")}</h2>
          <p>{t("stocksSourceNote")}</p>
        </div>
      </div>

      <section className="card master-card">
        <div className="card-title">
          <h3>{t("stocksFilters")}</h3>
          <span className="meta">{rows.length}/{stocks.length} {t("stocksCount")}</span>
        </div>
        <div className="master-toolbar">
          <div className="filter-bar">
            <div className="filter-group">
              <label>{t("stocksSearch")}</label>
              <input placeholder="MBB, FPT..." style={{ width: 170 }} value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="filter-group">
              <label>{t("stocksIndustry")}</label>
              <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
                <option value="">{t("stocksAllIndustries")}</option>
                {industries.map((x) => (
                  <option key={x} value={x}>{localizeField("Industry", x, lang)}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>{t("stocksValuation")}</label>
              <div className="filter-range">
                <select value={valMetric} onChange={(e) => setValMetric(e.target.value as (typeof VALUATION_METRICS)[number])}>
                  {VALUATION_METRICS.map((m) => (
                    <option key={m} value={m}>{m.replace("\n", " ")}</option>
                  ))}
                </select>
                <OpSelect value={valOp} onChange={setValOp} lang={lang} />
                <input className="value" type="number" step="0.1" placeholder="x" value={val1} onChange={(e) => setVal1(e.target.value)} />
                {valOp === "between" && (
                  <>
                    <span className="sep">–</span>
                    <input className="value value2" type="number" step="0.1" placeholder="x" value={val2} onChange={(e) => setVal2(e.target.value)} />
                  </>
                )}
              </div>
            </div>
            <div className="filter-group">
              <label>{t("stocksMos")} (%)</label>
              <div className="filter-range">
                <OpSelect value={mosOp} onChange={setMosOp} lang={lang} />
                <input className="value" type="number" step="1" placeholder="%" value={mos1} onChange={(e) => setMos1(e.target.value)} />
                {mosOp === "between" && (
                  <>
                    <span className="sep">–</span>
                    <input className="value value2" type="number" step="1" placeholder="%" value={mos2} onChange={(e) => setMos2(e.target.value)} />
                  </>
                )}
              </div>
            </div>
            <button className="ghost-btn" onClick={reset}>{t("stocksReset")}</button>
          </div>
          <div className="segmented" style={{ flexWrap: "wrap" }}>
            {STOCK_COLUMN_GROUPS.map((g) => (
              <button key={g.id} className={hidden.has(g.id) ? "" : "active"} onClick={() => toggleGroup(g.id)}>
                {lang === "vi" ? g.vi : g.en}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="master-table-wrap">
        <table className="master-table">
          <thead>
            <tr className="group-head">
              {groups.map((g) => (
                <th key={g.id} colSpan={g.cols.length} className={`group-${g.id}`}>
                  {lang === "vi" ? g.vi : g.en}
                </th>
              ))}
              <th rowSpan={2} className="stock-action-cell">{lang === "vi" ? "Thao tác" : "Actions"}</th>
            </tr>
            <tr className="col-head">
              {groups.flatMap((g) =>
                g.cols.map((c) => (
                  <th key={c.key} className={c.sticky ? `sticky-id ${c.sticky}` : ""}>
                    {lang === "vi" ? c.vi : c.en} <InfoButton metricKey={c.key} />
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.Stock as string}>
                {groups.flatMap((g) =>
                  g.cols.map((c) => {
                    const raw = s[c.key];
                    if (c.key === "Stock") {
                      return (
                        <td key={c.key} className={`${c.sticky ?? ""} st-ticker`}>
                          <button className="ghost-btn" onClick={() => openStock(s.Stock as string)}>{String(raw)}</button>
                        </td>
                      );
                    }
                    const display =
                      c.key === "Industry" || c.key === "Categorize" || c.key === "Materialization"
                        ? localizeField(c.key, raw, lang)
                        : formatByFmt(lang, c.fmt, raw);
                    const cls = typeof raw === "number" && c.fmt.startsWith("percent") ? (raw >= 0 ? "pos" : "neg") : "";
                    return (
                      <td key={c.key} className={`${c.sticky ?? ""} ${cls} ${c.fmt === "longtext" ? "text-clip" : ""}`}>
                        {display}
                      </td>
                    );
                  }),
                )}
                <td className="stock-action-cell"><button className="ghost-btn" aria-label={`${lang === "vi" ? "Sửa" : "Edit"} ${s.Stock}`} onClick={() => setEditing(s)}>{lang === "vi" ? "Sửa" : "Edit"}</button></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={1 + groups.reduce((a, g) => a + g.cols.length, 0)}>{t("stocksEmpty")}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {editing && <StockEditDialog stock={editing} stocks={stocks} lang={lang} onClose={() => setEditing(null)} />}
    </>
  );
}
