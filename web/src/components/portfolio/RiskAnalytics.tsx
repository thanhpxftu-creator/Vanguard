"use client";

import { useId, useState } from "react";
import { InfoButton } from "../InfoButton";
import { bn, num, pct } from "@/lib/format";
import { sharpeFromMonthlyStats, type RiskMetrics } from "@/lib/engine";
import type { Lang } from "@/lib/i18n";

export function RiskAnalytics({ risk, lang, nav, benchmark, readOnly=false }: { risk: RiskMetrics; lang: Lang; nav: number; benchmark: string;readOnly?:boolean }) {
  const L = (vi: string, en: string) => lang === "vi" ? vi : en;
  const id = useId();
  const [rate, setRate] = useState(String(risk.riskFreeAnnual * 100));
  const parsed = rate.trim() === "" ? NaN : Number(rate.replace(",", "."));
  const validRate = Number.isFinite(parsed) && parsed > -100 && parsed <= 100;
  const sharpe = validRate ? sharpeFromMonthlyStats(risk.meanMonthlyReturn, risk.volatility, parsed / 100) : null;
  const months = (date: string) => `${date.slice(5, 7)}/${date.slice(0, 4)}`;
  const varAmount = risk.monthlyVar95 !== null && nav > 0 ? Math.abs(risk.monthlyVar95) * nav : null;
  const rfLabel = validRate ? `${num(lang, parsed, 1)}%` : "—";
  return (
    <section id="portfolio-risk" className="card risk-section risk-analytics" aria-labelledby={`${id}-title`}>
      <div className="card-title">
        <div className="risk-title-wrap">
          <span className="risk-title-icon" aria-hidden="true">◇</span>
          <div><h3 id={`${id}-title`}>{readOnly?L("Rủi ro danh mục","Portfolio risk"):L("Phân tích rủi ro danh mục · Đối soát dữ liệu", "Portfolio risk analytics · Data reconciliation")}</h3>
            <p className="source-note">{L(`Tính từ ${risk.observations} lợi suất tháng đã lưu, sau điều chỉnh góp/rút vốn.`, `Based on ${risk.observations} saved monthly returns, adjusted for external flows.`)}</p></div>
        </div>
        {readOnly?<div className="risk-rate-reference"><span>{L("Rf giả định","Assumed Rf")}</span><strong>{rfLabel}{L("/năm","/year")}</strong></div>:<label className="risk-rate" htmlFor={`${id}-rf`}>
          <span>{L("Giả định Rf (%/năm)", "Assumed Rf (%/year)")}</span>
          <input id={`${id}-rf`} type="number" step="0.1" min="-99.9" max="100" value={rate} onChange={e => setRate(e.target.value)} aria-invalid={!validRate} />
        </label>}
      </div>
      <div className="risk-kpi-grid risk-mock-grid">
        <div className="risk-kpi" data-risk="var-monthly">
          <div className="rk-label">VaR (95% · 1M) <InfoButton metricKey="VAR_MONTHLY" /></div>
          <div className={`rk-value ${risk.monthlyVar95 !== null && risk.monthlyVar95 < 0 ? "neg" : ""}`}>{pct(lang, risk.monthlyVar95)}</div>
          <div className="rk-sub">{varAmount === null ? L("Cần ít nhất 3 lợi suất tháng", "Needs at least 3 monthly returns") : L(`Mức lỗ tham chiếu ≈ ${bn(lang, varAmount)} VND`, `Reference loss ≈ ${bn(lang, varAmount)} VND`)}</div>
        </div>
        <div className="risk-kpi" data-risk="mdd">
          <div className="rk-label">{L("Mức sụt giảm tối đa (MDD)", "Maximum drawdown (MDD)")} <InfoButton metricKey="MAXDD" /></div>
          <div className={`rk-value ${risk.maxDrawdown !== null && risk.maxDrawdown < 0 ? "neg" : ""}`}>{pct(lang, risk.maxDrawdown)}</div>
          <div className="rk-sub">{risk.drawdownPeak && risk.drawdownTrough ? L(`Đỉnh ${months(risk.drawdownPeak)} → đáy ${months(risk.drawdownTrough)}`, `Peak ${months(risk.drawdownPeak)} → trough ${months(risk.drawdownTrough)}`) : risk.maxDrawdown === 0 ? L("Chưa ghi nhận sụt giảm cuối tháng", "No month-end drawdown observed") : L("Cần chuỗi cuối tháng liên tục", "Needs a continuous month-end series")}</div>
        </div>
        <div className="risk-kpi" data-risk="sharpe">
          <div className="rk-label">Sharpe Ratio <InfoButton metricKey="SHARPE" /></div>
          <div className={`rk-value ${sharpe !== null ? sharpe < 0 ? "neg" : "pos" : ""}`} aria-live="polite">{num(lang, sharpe, 2)}</div>
          <div className="rk-sub">{sharpe === null ? !validRate ? L("Nhập Rf lớn hơn −100% và không quá 100%", "Enter Rf above −100% and at most 100%") : L("Cần ≥3 lợi suất và biến động khác 0", "Needs ≥3 returns and non-zero volatility") : L(`Rf giả định = ${rfLabel}/năm · quy năm`, `Assumed Rf = ${rfLabel}/year · annualized`)}</div>
        </div>
        <div className="risk-kpi" data-risk="beta">
          <div className="rk-label">{L("Hệ số Beta", "Beta factor")} <InfoButton metricKey="BETA" /></div>
          <div className="rk-value">{num(lang, risk.beta, 2)}</div>
          <div className="rk-sub">{benchmark} · {risk.benchmarkObservations} {L("cặp lợi suất tháng", "paired monthly returns")}</div>
        </div>
        <div className="risk-kpi" data-risk="volatility">
          <div className="rk-label">{L("Độ biến động (Volatility)", "Volatility")} <InfoButton metricKey="VOL" /></div>
          <div className="rk-value">{pct(lang, risk.volatility, 1).replace("+", "")}</div>
          <div className="rk-sub">{L("Quy năm từ lợi suất tháng · √12", "Annualized from monthly returns · √12")}</div>
        </div>
        <div className="risk-kpi" data-risk="tracking-error">
          <div className="rk-label">Tracking Error <InfoButton metricKey="TRACK" /></div>
          <div className="rk-value">{pct(lang, risk.trackingError, 1).replace("+", "")}</div>
          <div className="rk-sub">{L("So với", "Against")} {benchmark} · √12</div>
        </div>
      </div>
      <details className="risk-methodology" open={readOnly?undefined:true}><summary>{L("Phương pháp tính & giả định","Methodology & assumptions")}</summary><div className="risk-method-notes">
        <p>{L("VaR là phân vị lịch sử theo tháng; VaR 1 ngày cần chuỗi NAV ngày. MDD tính trên chỉ số lợi suất cuối tháng gốc 100, đã loại ảnh hưởng góp/rút vốn.", "VaR is a monthly historical percentile; daily VaR requires daily NAV. MDD uses the cash-flow-adjusted month-end return index, base 100.")}</p>
        <p>{readOnly?L("Sharpe sử dụng Rf giả định cố định 4,5%/năm trong toàn bộ kỳ tính. Đây không phải lãi suất thị trường được cập nhật.","Sharpe uses an assumed constant risk-free rate of 4.5% per year across the measurement period, rather than a live market rate."):L("Rf mặc định 4,5%/năm là giả định có thể chỉnh để so sánh Sharpe; đây là giả định cố định cho cả kỳ, không phải lãi suất thị trường được cập nhật.","The default 4.5% annual Rf is an editable assumption for comparing Sharpe, held constant across the period; it is not a live market rate.")}</p>

      </div></details>
        {risk.observations > 0 && risk.observations < 20 && <p className="risk-small-sample">{L(`Mẫu ngắn (${risk.observations} tháng): các ước lượng, đặc biệt VaR, chỉ dùng tham khảo.`, `Short sample (${risk.observations} months): estimates, especially VaR, are indicative.`)}</p>}
    </section>
  );
}
