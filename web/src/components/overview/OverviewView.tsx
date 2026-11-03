"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { InfoButton } from "../InfoButton";
import { LineChart } from "../charts/LineChart";
import { bn, pct } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { RiskMetrics, WindowKey } from "@/lib/engine";

export type ClientCard = {
  id: string;
  name: string;
  accountNo: string;
  joined: string;
  smaCount: number;
  asOf: string | null;
  aum: number | null;
  nav: number | null;
  margin: number | null;
  holdingsCount: number;
  windows: Array<{ key: WindowKey; ret: number | null; pl: number | null; benchRet: number | null }>;
  risk: RiskMetrics;
  chart: { labels: string[]; portfolio: number[]; benchmark: Array<number | null> };
  benchmarkLabel: string;
  hasBenchmark: boolean;
};

type Totals = { aum: number; nav: number; margin: number; clientCount: number; smaCount: number; asOf: string | null };

type Filter = { key: string; vi: string; en: string; kind: "money" | "pct"; get: (c: ClientCard) => number | null };
const win = (c: ClientCard, k: WindowKey) => c.windows.find((w) => w.key === k)?.ret ?? null;
const FILTERS: Filter[] = [
  { key: "aum", vi: "AUM", en: "AUM", kind: "money", get: (c) => c.aum },
  { key: "nav", vi: "NAV", en: "NAV", kind: "money", get: (c) => c.nav },
  { key: "ret1m", vi: "Lợi suất 1 tháng", en: "1M return", kind: "pct", get: (c) => win(c, "1M") },
  { key: "ret6m", vi: "Lợi suất 6 tháng", en: "6M return", kind: "pct", get: (c) => win(c, "6M") },
  { key: "ytd", vi: "Lợi suất YTD", en: "YTD return", kind: "pct", get: (c) => win(c, "YTD") },
  { key: "si", vi: "Lợi suất từ khi tham gia", en: "Since-inception return", kind: "pct", get: (c) => win(c, "SI") },
  { key: "mdd", vi: "Mức sụt giảm tối đa", en: "Max drawdown", kind: "pct", get: (c) => c.risk.maxDrawdown },
];

type Op = "all" | ">=" | "<=" | "between";
function inRange(v: number | null, op: Op, a: number | null, b: number | null): boolean {
  if (op === "all") return true;
  if (v === null) return false;
  if (op === ">=") return a === null || v >= a;
  if (op === "<=") return a === null || v <= a;
  return (a === null || v >= a) && (b === null || v <= b);
}
const parseNum = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s.replace(",", "."))) ? null : Number(s.replace(",", ".")));
const sgn = (v: number | null) => ((v ?? 0) > 0 ? "pos" : (v ?? 0) < 0 ? "neg" : "");

export function OverviewView({ lang, totals, cards }: { lang: Lang; totals: Totals; cards: ClientCard[] }) {
  const vi = lang === "vi";
  const [query, setQuery] = useState("");
  const [metric, setMetric] = useState(FILTERS[0].key);
  const [op, setOp] = useState<Op>("all");
  const [v1, setV1] = useState("");
  const [v2, setV2] = useState("");
  const def = FILTERS.find((f) => f.key === metric) ?? FILTERS[0];

  const rows = useMemo(() => {
    const q = query.trim().toUpperCase();
    return cards.filter((c) => {
      if (q && !`${c.name} ${c.id} ${c.accountNo}`.toUpperCase().includes(q)) return false;
      const raw = def.get(c);
      const scaled = raw === null ? null : def.kind === "pct" ? raw * 100 : raw / 1e9;
      return inRange(scaled, op, parseNum(v1), parseNum(v2));
    });
  }, [cards, query, def, op, v1, v2]);

  const reset = () => { setQuery(""); setMetric(FILTERS[0].key); setOp("all"); setV1(""); setV2(""); };
  const money = (v: number | null) => (v === null ? "—" : bn(lang, v, 1));

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <h2>{vi ? "Tổng quan khách hàng và danh mục" : "Client and portfolio overview"}</h2>
          <p>{vi ? "Theo dõi quy mô, hiệu suất và rủi ro trên toàn bộ danh mục quản lý." : "Track size, performance and risk across every managed portfolio."}</p>
        </div>
      </div>

      <section className="kpi-grid">
        <div className="kpi"><div className="label">AUM <InfoButton metricKey="AUM" /></div><div className="value">{money(totals.aum)}</div><div className="foot">{vi ? "Tổng quy mô tài sản quản lý" : "Total assets under management"}</div></div>
        <div className="kpi"><div className="label">NAV <InfoButton metricKey="NAV" /></div><div className="value">{money(totals.nav)}</div><div className="foot">{vi ? "Tổng giá trị tài sản ròng" : "Total net asset value"}</div></div>
        <div className="kpi"><div className="label">Margin <InfoButton metricKey="MARGIN" /></div><div className="value">{money(totals.margin)}</div><div className="foot">{vi ? "Tổng dư nợ tài trợ" : "Total financing outstanding"}</div></div>
        <div className="kpi"><div className="label">{vi ? "Khách hàng · SMA" : "Clients · SMAs"}</div><div className="value">{totals.clientCount} {vi ? "KH" : "clients"} · {totals.smaCount} SMA</div><div className="foot">{totals.asOf ? `${vi ? "Cập nhật đến" : "As of"} ${totals.asOf.split("-").reverse().join("/")}` : "—"}</div></div>
      </section>

      <section className="card">
        <div className="card-title">
          <div><h3>{vi ? "Danh sách khách hàng" : "Client list"}</h3><div className="source-note">{vi ? "Bấm “Chi tiết” để mở hồ sơ danh mục của khách." : "Click “Detail” to open the client’s portfolio."}</div></div>
          <span className="meta">{rows.length}/{cards.length} {vi ? "khách hàng" : "clients"}</span>
        </div>

        <div className="client-filter-shell">
          <div className="client-filter-top">
            <div className="client-filter-search"><input placeholder={vi ? "Tìm tên khách hàng, mã khách hàng hoặc số tài khoản..." : "Search client name, client ID or account number..."} value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            <button className="ghost-btn" onClick={reset}>{vi ? "Đặt lại" : "Reset"}</button>
          </div>
          <div className="filter-bar">
            <div className="filter-group">
              <label>{vi ? "Chỉ số" : "Metric"}</label>
              <select className="filter-control" value={metric} onChange={(e) => setMetric(e.target.value)}>
                {FILTERS.map((f) => <option key={f.key} value={f.key}>{vi ? f.vi : f.en}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>{vi ? "Giá trị" : "Value"}</label>
              <div className="filter-range">
                <select className="operator" value={op} onChange={(e) => setOp(e.target.value as Op)}>
                  <option value="all">{vi ? "Tất cả" : "All"}</option><option value=">=">≥</option><option value="<=">≤</option><option value="between">{vi ? "Khoảng" : "Between"}</option>
                </select>
                <input className="value" placeholder={def.kind === "pct" ? "%" : vi ? "tỷ" : "bn"} value={v1} onChange={(e) => setV1(e.target.value)} />
                {op === "between" && (<><span className="sep">–</span><input className="value value2" value={v2} onChange={(e) => setV2(e.target.value)} /></>)}
              </div>
            </div>
          </div>
        </div>

        {rows.map((c) => {
          const navShare = c.aum ? ((c.nav ?? 0) / c.aum) * 100 : 0;
          return (
            <article className="client-split" key={c.id}>
              <div className="left">
                <div className="client-name">{c.name}</div>
                <div className="client-id">{c.id} · {c.accountNo} · {c.smaCount} SMA</div>
                <div className="cs-caption" style={{ marginTop: 14 }}>AUM</div>
                <div className="cs-aum">{money(c.aum)}</div>
                <div className="source-note">{vi ? "Tổng tài sản gồm NAV và margin" : "Total assets: NAV plus margin"}</div>
                <div className="cs-tiles">
                  <div className="cs-tile"><span className="cs-caption">NAV</span><b>{money(c.nav)}</b></div>
                  <div className="cs-tile"><span className="cs-caption">Margin</span><b>{money(c.margin)}</b></div>
                  <div className="cs-tile"><span className="cs-caption">{vi ? "Mã CP" : "Names"}</span><b>{c.holdingsCount}</b></div>
                </div>
                <div className="cs-bar"><span style={{ width: `${Math.max(0, Math.min(100, navShare))}%` }} /></div>
                <div className="source-note" style={{ display: "flex", justifyContent: "space-between" }}><span>NAV {navShare.toFixed(0)}%</span><span>Margin {(100 - navShare).toFixed(0)}%</span></div>
                <div className="cs-caption" style={{ marginTop: 14 }}>{vi ? "Rủi ro theo tháng" : "Monthly risk"} · {c.risk.observations} {vi ? "kỳ" : "obs."}</div>
                <div className="cs-risk">
                  <div><div className="k">{vi ? "Mức sụt giảm tối đa" : "Max drawdown"}</div><div className={`v ${sgn(c.risk.maxDrawdown)}`}>{pct(lang, c.risk.maxDrawdown)}</div></div>
                  <div><div className="k">Beta</div><div className="v">{c.risk.beta === null ? "—" : c.risk.beta.toFixed(2)}</div></div>
                  <div><div className="k">{vi ? "Độ biến động" : "Volatility"}</div><div className="v">{pct(lang, c.risk.volatility, 1).replace("+", "")}</div></div>
                  <div><div className="k">Tracking Error</div><div className="v">{pct(lang, c.risk.trackingError, 1).replace("+", "")}</div></div>
                </div>
                <Link className="ghost-btn" href={`/portfolio?client=${c.id}`} style={{ display: "block", textAlign: "center", marginTop: 14 }}>{vi ? "Mở hồ sơ danh mục →" : "Open portfolio →"}</Link>
              </div>
              <div className="right">
                <div className="card-title">
                  <div><h3>{vi ? "Hiệu quả đầu tư cổ phiếu" : "Equity investment performance"}</h3><div className="source-note">{vi ? "Cập nhật đến" : "As of"} {c.asOf ? c.asOf.split("-").reverse().join("/") : "—"} · {vi ? "so với" : "vs"} {c.benchmarkLabel} · {vi ? "gốc 100" : "base 100"}</div></div>
                  <Link className="ghost-btn" href={`/portfolio?client=${c.id}`}>{vi ? "Chi tiết →" : "Detail →"}</Link>
                </div>
                {c.chart.labels.length > 0 ? (
                  <LineChart
                    labels={c.chart.labels}
                    datasets={[
                      { label: vi ? "Danh mục" : "Portfolio", data: c.chart.portfolio, color: "--blue" },
                      ...(c.hasBenchmark ? [{ label: c.benchmarkLabel, data: c.chart.benchmark, color: "--muted", dashed: true }] : []),
                    ]}
                    height={240}
                    yFormat={(v) => v.toFixed(0)}
                  />
                ) : <p>{vi ? "Chưa có kỳ sao kê nào." : "No statement periods yet."}</p>}
                <table className="perf-matrix">
                  <thead><tr><th>{vi ? "Chỉ tiêu" : "Metric"}</th>{c.windows.map((w) => <th key={w.key}>{w.key}</th>)}</tr></thead>
                  <tbody>
                    <tr><td>{vi ? "Lợi suất (%)" : "Return (%)"}</td>{c.windows.map((w) => <td key={w.key} className={sgn(w.ret)}>{pct(lang, w.ret)}</td>)}</tr>
                    <tr><td>{vi ? "Lãi/lỗ (tỷ VND)" : "P/L (VND bn)"}</td>{c.windows.map((w) => <td key={w.key} className={sgn(w.pl)}>{w.pl === null ? "—" : `${w.pl >= 0 ? "+" : "−"}${(Math.abs(w.pl) / 1e9).toLocaleString(vi ? "vi-VN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</td>)}</tr>
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
        {rows.length === 0 && <p>{vi ? "Không có kết quả phù hợp." : "No matching results."}</p>}
      </section>
    </>
  );
}
