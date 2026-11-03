import { query } from "./db";

export async function latestTradeDate(): Promise<string | null> {
  const rows = await query<{ d: string | null }>(`select max(trade_date) as d from app.stock_daily`);
  return rows[0]?.d ?? null;
}

// Giá trị chỉ số theo ngày từ `from`
export async function loadIndexValues(code: string, from: string): Promise<Map<string, number>> {
  const rows = await query<{ trade_date: string; value: number }>(
    `select trade_date, value from app.index_daily where index_code = $1
      and (trade_date >= $2 or trade_date = (select max(trade_date) from app.index_daily where index_code=$1 and trade_date<$2))
      order by trade_date`,
    [code, from],
  );
  return new Map(rows.map((r) => [r.trade_date, r.value]));
}

export async function listIndices() {
  return query<{ code: string; name_vi: string; name_en: string; note_vi: string | null; note_en: string | null }>(
    `select code, name_vi, name_en, note_vi, note_en from app.indices order by sort_order`,
  );
}
