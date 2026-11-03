import { requireAdminPage } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { listClients } from "@/lib/clients";
import { getClientView, type HistoryRow } from "@/lib/portfolio";
import { listIndices } from "@/lib/market";
import { query } from "@/lib/db";
import { InputData } from "@/components/input/InputData";

export const dynamic = "force-dynamic";

export default async function InputPage() {
  await requireAdminPage();
  const lang = await getLang();
  const [clients, indices, stocks] = await Promise.all([
    listClients(),
    listIndices(),
    query<{ symbol: string; company_name: string; industry: string | null }>(
      "select symbol, company_name, industry from app.stocks order by sort_order",
    ),
  ]);

  // Lịch sử theo tháng của từng SMA để xem lại trước khi nhập kỳ mới
  const histories: Record<string, HistoryRow[]> = {};
  for (const c of clients) {
    for (const s of c.smas) {
      const view = await getClientView(c.id, s.id);
      histories[s.id] = view?.history ?? [];
    }
  }

  return (
    <InputData
      lang={lang}
      clients={clients}
      stocks={stocks.map((s) => ({ symbol: s.symbol, name: s.company_name, industry: s.industry }))}
      indices={indices.map((i) => ({ code: i.code, label: lang === "vi" ? i.name_vi : i.name_en }))}
      histories={histories}
    />
  );
}
