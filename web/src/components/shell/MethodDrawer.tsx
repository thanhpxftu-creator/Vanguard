"use client";

import { useEffect, useMemo, useState } from "react";
import { METRIC_DICTIONARY, RISK_METRIC_DETAILS } from "@/lib/data/dictionary";
import { makeT } from "@/lib/i18n/messages";
import { useShell } from "./context";

// Từ điển chỉ số: danh sách có tìm kiếm, bấm vào để xem ý nghĩa, công thức, và cách đọc cho chỉ số rủi ro
export function MethodDrawer({ initialKey, onClose }: { initialKey: string | null | undefined; onClose: () => void }) {
  const { lang } = useShell();
  const t = makeT(lang);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const open = initialKey !== undefined;

  useEffect(() => {
    if (initialKey !== undefined) {
      setSelected(initialKey);
      setQuery("");
    }
  }, [initialKey]);

  const items = useMemo(() => {
    const q = query.trim().toUpperCase();
    return Object.keys(METRIC_DICTIONARY)
      .map((k) => ({ key: k, title: METRIC_DICTIONARY[k][lang].title, meaning: METRIC_DICTIONARY[k][lang].meaning }))
      .filter((it) => !q || it.title.toUpperCase().includes(q) || it.key.toUpperCase().includes(q));
  }, [lang, query]);

  if (!open) return null;

  const entry = selected ? METRIC_DICTIONARY[selected]?.[lang] : null;
  const risk = selected ? RISK_METRIC_DETAILS[selected]?.[lang] : null;

  return (
    <div className="method-overlay open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="method-drawer">
        <div className="method-head">
          <div className="method-head-row">
            <div>
              <h2>{entry ? entry.title : t("dictTitle")}</h2>
              {!entry && <p>{t("dictSub")}</p>}
            </div>
            <button className="close-btn" onClick={onClose}>×</button>
          </div>
          {!entry && (
            <div className="method-search">
              <input placeholder={t("dictSearch")} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          )}
        </div>

        {entry ? (
          <div>
            <button className="ghost-btn" onClick={() => setSelected(null)} style={{ marginBottom: 12 }}>←</button>
            <div className="method-principle"><b>{t("dictMeaning")}:</b> {entry.meaning}</div>
            {entry.formula && (
              <div className="method-principle"><b>{t("dictFormula")}:</b> {entry.formula}</div>
            )}
            {risk && (
              <>
                <div className="method-principle"><b>{t("dictRead")}:</b> {risk.read}</div>
                <div className="method-principle"><b>{t("dictInputs")}:</b> {risk.inputs}</div>
                <div className="method-principle"><b>{t("dictCaveat")}:</b> {risk.caveat}</div>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="method-principle"><b>{t("dictPrinciple")}</b> {t("dictPrincipleText")}</div>
            <div className="method-list">
              {items.map((it) => (
                <button key={it.key} className="method-item" style={{ textAlign: "left", cursor: "pointer", width: "100%", color: "inherit" }} onClick={() => setSelected(it.key)}>
                  <div className="method-title">{it.title}</div>
                  <div className="method-desc">{it.meaning}</div>
                </button>
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
