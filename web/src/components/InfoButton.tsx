"use client";

import { useShell } from "./shell/context";

// Nút ⓘ mở từ điển chỉ số tại đúng chỉ số
export function InfoButton({ metricKey }: { metricKey: string }) {
  const { openDictionary } = useShell();
  return (
    <button className="info-btn" title={metricKey} onClick={() => openDictionary(metricKey)} aria-label="info">
      ⓘ
    </button>
  );
}
