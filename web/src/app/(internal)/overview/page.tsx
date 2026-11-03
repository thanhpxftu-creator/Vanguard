import { requireAdminPage } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { getOverview } from "@/lib/portfolio";
import { listIndices } from "@/lib/market";
import { OverviewView, type ClientCard } from "@/components/overview/OverviewView";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  await requireAdminPage();
  const lang = await getLang();
  const [overview, indices] = await Promise.all([getOverview(), listIndices()]);
  const label = (code: string) => {
    const i = indices.find((x) => x.code === code);
    return i ? (lang === "vi" ? i.name_vi : i.name_en) : code;
  };
  const cards: ClientCard[] = overview.clients.map((v) => ({
    id: v.client.id,
    name: v.client.name,
    accountNo: v.client.accountNo,
    joined: v.client.joined,
    smaCount: v.smas.length,
    asOf: v.asOf,
    aum: v.latest?.aum ?? null,
    nav: v.latest?.nav ?? null,
    margin: v.latest?.margin ?? null,
    holdingsCount: v.holdings.length,
    windows: v.windows,
    risk: v.risk,
    chart: v.chart,
    benchmarkLabel: label(v.benchmark),
    hasBenchmark: v.hasBenchmark,
  }));
  return <OverviewView lang={lang} totals={{ aum: overview.aum, nav: overview.nav, margin: overview.margin, clientCount: overview.clientCount, smaCount: overview.smaCount, asOf: overview.asOf }} cards={cards} />;
}
