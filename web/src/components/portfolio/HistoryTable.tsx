import type { Lang } from "@/lib/i18n";
import type { HistoryRow } from "@/lib/portfolio";
import { pct } from "@/lib/format";

const SOURCE_LABEL: Record<string, { vi: string; en: string }> = {
  excel_tracking: { vi: "Excel Tracking", en: "Excel Tracking" },
  statement: { vi: "Sao kê", en: "Statement" },
};

// Timeline theo tháng: mỗi cột là một kỳ, đơn vị tỷ VND. Hiển thị được cả ở server lẫn client component.
export function HistoryTable({ lang, rows, limit = 14 }: { lang: Lang; rows: HistoryRow[]; limit?: number }) {
  const vi = lang === "vi";
  const shown = rows.slice(-limit);
  if (shown.length === 0) {
    return <div className="empty-state">{vi ? "Chưa có snapshot lịch sử. Nhập sao kê đầu tiên để bắt đầu chuỗi dữ liệu." : "No history yet. Enter the first statement to start the series."}</div>;
  }
  const bn = (v: number | null) => (v === null ? "—" : (v / 1e9).toLocaleString(vi ? "vi-VN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const tickers = [...new Set(shown.flatMap((r) => r.positions.map((p) => p.symbol)))].sort();
  const metrics: Array<[string, (r: HistoryRow) => number]> = [
    ["AUM", (r) => r.aum],
    ["Cash", (r) => r.cash],
    ["Equity MV", (r) => r.equity],
    ["Margin", (r) => r.margin],
    ["NAV", (r) => r.nav],
  ];
  return (
    <div className="timeline-scroll">
      <table className="master-table timeline-table">
        <thead>
          <tr>
            <th className="timeline-label">{vi ? "Kỳ" : "Period"}</th>
            {shown.map((r) => (
              <th key={r.asOf} title={vi ? SOURCE_LABEL[r.source].vi : SOURCE_LABEL[r.source].en}>
                {r.asOf.slice(5, 7)}/{r.asOf.slice(2, 4)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.map(([label, pick]) => (
            <tr key={label}>
              <th className="timeline-label">{label}</th>
              {shown.map((r) => (
                <td key={r.asOf} className="num">{bn(pick(r))}</td>
              ))}
            </tr>
          ))}
          <tr>
            <th className="timeline-label">{vi ? "Return tháng" : "Monthly return"}</th>
            {shown.map((r) => (
              <td key={r.asOf} className={`num ${(r.ret ?? 0) > 0 ? "pos" : (r.ret ?? 0) < 0 ? "neg" : ""}`}>
                {pct(lang, r.ret)}
              </td>
            ))}
          </tr>
          <tr>
            <th className="timeline-label timeline-section" colSpan={shown.length + 1}>
              {vi ? "Giá trị nắm giữ theo mã (tỷ VND)" : "Holding value by ticker (VND bn)"}
            </th>
          </tr>
          {tickers.map((t) => (
            <tr key={t}>
              <th className="timeline-label">{t}</th>
              {shown.map((r) => {
                const h = r.positions.find((p) => p.symbol === t);
                return <td key={r.asOf} className="num">{h ? bn(h.marketValue) : "—"}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
