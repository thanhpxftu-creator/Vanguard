"use client";

import { LineChart } from "../charts/LineChart";
import type { Lang } from "@/lib/i18n";

// Biểu đồ NAV của danh mục và chỉ số tham chiếu (gốc 100)
export function PerformanceChart({
  lang,
  labels,
  nav,
  benchmark,
  benchmarkLabel,
}: {
  lang: Lang;
  labels: string[];
  nav: number[];
  benchmark: Array<number | null>;
  benchmarkLabel: string;
}) {
  return (
    <>
      <LineChart
        labels={labels}
        datasets={[
          { label: lang === "vi" ? "Danh mục" : "Portfolio", data: nav, color: "--blue" },
          { label: benchmarkLabel, data: benchmark, color: "--muted", dashed: true },
        ]}
        height={300}
        yFormat={(v) => v.toFixed(1)}
      />
    </>
  );
}
