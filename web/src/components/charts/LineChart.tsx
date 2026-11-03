"use client";

import { useEffect, useRef } from "react";
import {
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";

Chart.register(CategoryScale, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip);

export type LineDataset = {
  label: string;
  data: Array<number | null>;
  color: string; // tên biến CSS, ví dụ "--blue"
  dashed?: boolean;
  yAxisID?: "y" | "y1";
};

function cssVar(name: string, fallback: string, target:Element=document.documentElement): string {
  const v = getComputedStyle(target).getPropertyValue(name).trim();
  return v || fallback;
}

// Biểu đồ đường dùng Chart.js. Màu lấy từ biến CSS nên đổi theme vẫn đúng.
export function LineChart({
  labels,
  datasets,
  height = 260,
  yFormat,
  y1Format,
}: {
  labels: string[];
  datasets: LineDataset[];
  height?: number;
  yFormat?: (v: number) => string;
  y1Format?: (v: number) => string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const themeTarget=canvas.closest(".app-shell")??document.documentElement;
    const grid = cssVar("--grid", "#e1e0d9",themeTarget);
    const muted = cssVar("--muted", "#898781",themeTarget);
    const hasY1 = datasets.some((d) => d.yAxisID === "y1");
    const chart = new Chart(canvas, {
      type: "line",
      data: {
        labels,
        datasets: datasets.map((d) => ({
          label: d.label,
          data: d.data,
          borderColor: cssVar(d.color, "#2a78d6",themeTarget),
          backgroundColor: "transparent",
          borderWidth: 1.6,
          pointRadius: 0,
          borderDash: d.dashed ? [4, 3] : undefined,
          tension: 0.15,
          spanGaps: true,
          yAxisID: d.yAxisID ?? "y",
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "bottom", labels: { color: muted, boxWidth: 12 } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y;
                const fmt = ctx.dataset.yAxisID === "y1" ? y1Format : yFormat;
                return `${ctx.dataset.label}: ${v === null ? "—" : fmt ? fmt(v) : v.toFixed(2)}`;
              },
            },
          },
        },
        scales: {
          x: { ticks: { color: muted, maxTicksLimit: 8, maxRotation: 0 }, grid: { display: false } },
          y: {
            ticks: { color: muted, callback: (v) => (yFormat ? yFormat(Number(v)) : v) },
            grid: { color: grid },
          },
          ...(hasY1
            ? {
                y1: {
                  position: "right" as const,
                  ticks: { color: muted, callback: (v: string | number) => (y1Format ? y1Format(Number(v)) : v) },
                  grid: { display: false },
                },
              }
            : {}),
        },
      },
    });
    return () => chart.destroy();
  }, [labels, datasets, yFormat, y1Format]);

  return (
    <div style={{ position: "relative", height }}>
      <canvas ref={ref} />
    </div>
  );
}
