import { requireAdminPage } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { listStocks } from "@/lib/stocks";
import { StockDatabase } from "@/components/stocks/StockDatabase";

export const dynamic = "force-dynamic";

export default async function StocksPage() {
  await requireAdminPage();
  const lang = await getLang();
  const stocks = await listStocks();
  return <StockDatabase lang={lang} stocks={stocks} />;
}
