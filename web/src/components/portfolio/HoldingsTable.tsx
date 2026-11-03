"use client";

import { useShell } from "../shell/context";
import { bn, num, pct, price } from "@/lib/format";

export type HoldingDisplay = {
  symbol: string;
  name: string;
  weight: number;
  quantity: number | null;
  price: number | null;
  marketValue: number;
};

// Bảng nắm giữ theo mã. Bấm mã để mở hồ sơ cổ phiếu.
export function HoldingsTable({ rows }: { rows: HoldingDisplay[] }) {
  const { lang, openStock } = useShell();
  const vi = lang === "vi";
  if (rows.length === 0) return <p>{vi ? "Chưa có vị thế ở kỳ này." : "No holdings in this period."}</p>;
  return (
    <div className="master-table-wrap">
      <table className="master-table">
        <thead>
          <tr>
            <th>#</th>
            <th>{vi ? "Mã" : "Ticker"}</th>
            <th>{vi ? "Tên công ty" : "Company"}</th>
            <th className="num">{vi ? "Tỷ trọng" : "Weight"}</th>
            <th className="num">{vi ? "Khối lượng" : "Quantity"}</th>
            <th className="num">{vi ? "Giá cuối kỳ" : "Closing price"}</th>
            <th className="num">{vi ? "Giá trị thị trường" : "Market value"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.symbol}>
              <td>{i + 1}</td>
              <td><button className="ghost-btn" onClick={() => openStock(r.symbol)}>{r.symbol}</button></td>
              <td>{r.name}</td>
              <td className="num">{pct(lang, r.weight, 2).replace("+", "")}</td>
              <td className="num">{r.quantity === null ? "—" : num(lang, r.quantity, 0)}</td>
              <td className="num">{r.price === null ? "—" : price(lang, r.price)}</td>
              <td className="num">{bn(lang, r.marketValue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
