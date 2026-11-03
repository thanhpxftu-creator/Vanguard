"use client";

import { useEffect, useRef } from "react";
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from "chart.js";
import { num } from "@/lib/format";
import type { Flow } from "@/lib/engine";
import type { Lang } from "@/lib/i18n";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

// One bar per recorded flow, matching the reference HTML; withdrawals sit below zero.
export function ContributionChart({ flows, lang }: { flows: Array<Flow & { smaId: string }>; lang: Lang }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const vi = lang === "vi";
  const hasWithdrawals = flows.some(f => f.type === "Withdrawal");
  useEffect(() => {
    if (!canvas.current || flows.length === 0) return;
    let chart: Chart<"bar"> | undefined;
    const render = () => {
      chart?.destroy();
      const style = getComputedStyle(canvas.current?.closest(".app-shell")??document.documentElement);
      const color = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
      chart = new Chart(canvas.current!, {
        type: "bar",
        data: {
          labels: flows.map(f => `${f.date.slice(8,10)}/${f.date.slice(5,7)}/${f.date.slice(2,4)}`),
          datasets: [{
            label: vi ? "Dòng vốn (tỷ VND)" : "Cash flows (VND bn)",
            data: flows.map(f => (f.type === "Withdrawal" ? -f.amount : f.amount) / 1e9),
            backgroundColor: flows.map(f => f.type === "Withdrawal" ? color("--red", "#d03b3b") : color("--blue", "#2a78d6")),
            borderRadius: 4, barPercentage: .52, maxBarThickness: 54,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false, animation: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: {
              title: items => items[0] ? flows[items[0].dataIndex].date.split("-").reverse().join("/") : "",
              label: context => {
                const flow = flows[context.dataIndex];
                const label = flow.type === "Withdrawal" ? (vi ? "Rút vốn" : "Withdrawal") : (vi ? "Góp vốn" : "Contribution");
                return `${label}: ${num(lang, flow.amount)} VND`;
              },
            } },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: color("--muted", "#898781"), maxTicksLimit: 8, maxRotation: 30, minRotation: 0 } },
            y: { beginAtZero: true,
              grid: { color: color("--grid", "#e1e0d9") },
              ticks: { color: color("--muted", "#898781"), callback: value => `${num(lang, Number(value), 2)} ${vi ? "tỷ" : "bn"}` },
            },
          },
        },
      });
    };
    render();
    const observer = new MutationObserver(render);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { observer.disconnect(); chart?.destroy(); };
  }, [flows, lang, vi]);

  return (
    <div className="contribution-chart-panel">
      <div className="contribution-chart-head">
        <h4>{hasWithdrawals ? (vi ? "Biểu đồ góp / rút vốn" : "Cash Flow Breakdown") : (vi ? "Biểu đồ dòng vốn góp (Contribution Breakdown)" : "Contribution Breakdown")}</h4>
        <span>{flows.length} {vi ? "đợt · Tỷ VND" : "flows · VND bn"}</span>
      </div>
      {flows.length === 0 ? <div className="contribution-chart-empty">{vi ? "Chưa có dòng vốn để vẽ biểu đồ." : "No cash flows to chart yet."}</div> : <>
        <div className="contribution-chart-canvas">
          <canvas ref={canvas} role="img" aria-label={vi ? "Biểu đồ cột góp vốn và rút vốn theo từng đợt. Dữ liệu chi tiết trong bảng bên cạnh." : "Bar chart of individual contributions and withdrawals. Exact values are available in the adjacent table."} />
        </div>
        <div className="contribution-chart-legend" aria-hidden="true">
          <span><i className="contribution-key" />{vi ? "Góp vốn" : "Contribution"}</span>
          {hasWithdrawals && <span><i className="withdrawal-key" />{vi ? "Rút vốn (dưới mốc 0)" : "Withdrawal (below zero)"}</span>}
        </div>
      </>}
    </div>
  );
}
