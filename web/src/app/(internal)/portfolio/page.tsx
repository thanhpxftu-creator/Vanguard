import { requireUserPage } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getLang } from "@/lib/i18n";
import { makeT } from "@/lib/i18n/messages";
import { listClients } from "@/lib/clients";
import { getClientView } from "@/lib/portfolio";
import { listIndices } from "@/lib/market";
import { bn, num, pct } from "@/lib/format";
import { InfoButton } from "@/components/InfoButton";
import { QuerySelect } from "@/components/QuerySelect";
import { PerformanceChart } from "@/components/portfolio/PerformanceChart";
import { HoldingsTable } from "@/components/portfolio/HoldingsTable";
import { ContributionChart } from "@/components/portfolio/ContributionChart";
import { RiskAnalytics } from "@/components/portfolio/RiskAnalytics";
import { ClientPortfolioNav } from "@/components/portfolio/ClientPortfolioNav";
import { ClientReports } from "@/components/portfolio/ClientReports";
import { listClientReports } from "@/lib/reports";
import { HistoryTable } from "@/components/portfolio/HistoryTable";

export const dynamic = "force-dynamic";

type SearchParams = { client?: string; sma?: string; bench?: string; month?: string };

const sgn = (v: number | null | undefined) => ((v ?? 0) > 0 ? "pos" : (v ?? 0) < 0 ? "neg" : "");

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user=await requireUserPage();
  const readOnly=user.role!=="admin";
  const lang = await getLang();
  const t = makeT(lang);
  const vi = lang === "vi";
  const sp = await searchParams;
  if(user.role==="customer"&&sp.client&&sp.client!==user.clientId)notFound();
  const clients = await listClients(user.role==="customer"?user.clientId:undefined);

  if (clients.length === 0) {
    return <div className="card"><p>{vi ? "Chưa có khách hàng. Thêm ở tab INPUT DATA." : "No clients yet. Add one in INPUT DATA."}</p></div>;
  }

  const client = clients.find((c) => c.id === sp.client) ?? clients[0];
  if(readOnly&&sp.sma&&sp.sma!=="all"&&!client.smas.some(s=>s.id===sp.sma))notFound();
  const indices = await listIndices();
  const bench = indices.some((i) => i.code === sp.bench) ? (sp.bench as string) : client.benchmark;
  const [view, reports] = await Promise.all([getClientView(client.id, sp.sma ?? "all", bench), listClientReports(client.id)]);
  if (!view) return null;

  const benchLabel = (code: string) => {
    const i = indices.find((x) => x.code === code);
    return i ? (vi ? i.name_vi : i.name_en) : code;
  };
  const latest = view.latest;
  const months = [...new Set(view.trades.map((x) => x.date.slice(0, 7)))].sort().reverse();
  const month = sp.month && months.includes(sp.month) ? sp.month : "all";
  const trades = view.trades.filter((x) => month === "all" || x.date.startsWith(month)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const monthLabel = (d: string | null) => (d ? `${d.slice(5, 7)}/${d.slice(0, 4)}` : "—");
  const dmy = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");
  const scopeHref = (sma: string) => `/portfolio?client=${client.id}&sma=${sma}&bench=${bench}`;
  const asOfLabel = `${vi ? "Tính đến" : "As of"} ${dmy(view.asOf)}`;
  const marginShare = latest && latest.aum > 0 ? latest.margin / latest.aum : null;
  const windowLabel: Record<string, string> = {
    "1M": vi ? "1M (1 tháng)" : "1M (1 month)",
    "3M": vi ? "3M (3 tháng)" : "3M (3 months)",
    "6M": vi ? "6M (6 tháng)" : "6M (6 months)",
    YTD: vi ? "YTD (từ đầu năm)" : "YTD (year to date)",
    SI: vi ? "SI (từ khi tham gia)" : "SI (since inception)",
  };
  // Từ điển chỉ số chỉ có mục cho 1M / 6M / SI
  const windowMetric: Record<string, string> = { "1M": "RET1M", "6M": "RET6M", SI: "RETSI" };

  const flows = [...view.flows].sort((a,b) => a.date.localeCompare(b.date) || a.smaId.localeCompare(b.smaId));
  const cumContribution = flows.filter((f) => f.type === "Contribution").reduce((a, f) => a + f.amount, 0);
  const cumWithdrawal = flows.filter((f) => f.type === "Withdrawal").reduce((a, f) => a + f.amount, 0);
  const accounts = view.smas.map((s) => s.id).join(", ");

  return (
    <>
      {readOnly ? <>
        <header className="client-hero">
          <div className="client-hero-copy">
            <span className="client-eyebrow">{vi?"TÀI KHOẢN ĐẦU TƯ":"INVESTMENT ACCOUNT"} · {client.id}</span>
            <h1>{vi?"Danh mục của tôi":"My portfolio"}</h1>
            <p className="client-owner-name">{client.name}</p>
            <div className="client-account-meta"><span>{client.broker} · {client.accountNo}</span><span>{vi?"Tham gia":"Joined"} {dmy(client.joined)}</span></div>
          </div>
          <div className="client-hero-actions">
            <span className="client-readonly-badge"><span aria-hidden="true">◉</span>{vi?"Quyền chỉ xem":"Read-only access"}</span>
            <a className="client-report-link" href="#client-monthly-reports">{vi?"Xem báo cáo":"View reports"}<span aria-hidden="true">↗</span></a>
          </div>
        </header>
        <div className="client-scope-bar">
          <div className="client-scope-choice"><span className="client-scope-label">{vi?"Danh mục đang xem":"Viewing portfolio"}</span>
            {client.smas.length>1?<QuerySelect param="sma" value={view.scope} label={vi?"Chọn SMA":"Select SMA"} options={[{value:"all",label:vi?"Tất cả SMA (gộp)":"All SMAs (consolidated)"},...client.smas.map(s=>({value:s.id,label:`${s.name} · ${s.id}`}))]} />:<strong>{client.smas[0]?.name??"SMA"}<span>{client.smas[0]?.id}</span></strong>}
          </div>
          <div className="client-asof"><span className="client-status-dot" aria-hidden="true" />{vi?"Số liệu đến":"Data as of"}<strong>{dmy(view.asOf)}</strong></div>
        </div>
        {latest&&<ClientPortfolioNav lang={lang} />}
      </> : <>
      <div className="page-head">
        <div className="page-title">
          <h2>{readOnly?(vi?"Danh mục của tôi":"My portfolio"):t("portfolioTitle")}</h2>
          <p>{client.accountNo} · {client.name} · {vi ? "Tham gia" : "Joined"} {dmy(client.joined)}</p>
        </div>
        {!readOnly&&<div className="page-actions"><a className="primary-btn report-import-link" href="#client-monthly-reports">{vi ? "Nhập báo cáo PDF" : "Import PDF report"}</a></div>}
      </div>

      <div className="client-tabs">
        {clients.map((c) => (
          <Link key={c.id} href={`/portfolio?client=${c.id}`} className={c.id === client.id ? "active" : ""}>
            {c.name} · {c.smas.length} SMA
          </Link>
        ))}
      </div>

      {client.smas.length > 1 && (
        <div className="sma-scope">
          <Link href={scopeHref("all")} className={view.scope === "all" ? "active" : ""}>{vi ? "Tất cả SMA (gộp)" : "All SMAs (consolidated)"}</Link>
          {client.smas.map((s) => (
            <Link key={s.id} href={scopeHref(s.id)} className={view.scope === s.id ? "active" : ""}>{s.id} · {s.name}</Link>
          ))}
        </div>
      )}
      </>}

      {!latest ? (
        <div className="card"><p>{readOnly?(vi?"Dữ liệu danh mục sẽ hiển thị sau khi kỳ sao kê được cập nhật.":"Your portfolio will appear once the statement is updated."):(vi?"SMA này chưa có kỳ sao kê nào. Nhập ở tab INPUT DATA → Cập nhật sao kê tháng.":"This SMA has no statement yet. Enter one in INPUT DATA → Monthly statement update.")}</p></div>
      ) : (
        <>
          <section id="portfolio-overview" className="card kpi-group">
            <div className="card-title">
              <div>
                <h3>{readOnly?(vi?"Tổng quan tài sản":"Asset overview"):(vi?"Vốn & tài sản":"Capital & assets")}</h3>
                <div className="source-note">{readOnly?(vi?"Số dư theo kỳ sao kê gần nhất":"Balances from the latest statement"):(vi?"Quy mô tài sản ròng, dư nợ margin và ngày tham gia hợp đồng SMA":"Net asset size, margin debt and SMA contract start date")} · {asOfLabel}</div>
              </div>
            </div>
            <div className="portfolio-kpis kpi-group-4">
              <div className="mini-kpi">
                <div className="label">NAV <InfoButton metricKey="NAV" /></div>
                <div className="value accent">{bn(lang, latest.nav)}</div>
                <div className="sub">{num(lang, latest.nav)} VND · {vi ? "Vốn ròng" : "Net equity"}</div>
              </div>
              <div className="mini-kpi">
                <div className="label">{vi ? "Dư nợ margin" : "Margin debt"} <InfoButton metricKey="MARGIN" /></div>
                <div className="value">{bn(lang, latest.margin)}</div>
                <div className="sub">{num(lang, latest.margin)} VND · {marginShare === null ? "—" : `${pct(lang, marginShare, 1).replace("+", "")} AUM`}</div>
              </div>
              <div className="mini-kpi">
                <div className="label">{vi ? "AUM (tổng tài sản)" : "AUM (total assets)"} <InfoButton metricKey="AUM" /></div>
                <div className="value accent">{bn(lang, latest.aum)}</div>
                <div className="sub">{num(lang, latest.aum)} VND · {vi ? "Tổng tài sản" : "Total assets"}</div>
              </div>
              <div className="mini-kpi">
                <div className="label">{readOnly?(vi?"Số cổ phiếu nắm giữ":"Holdings count"):(vi?"Ngày tham gia":"Joined")} <InfoButton metricKey={readOnly?"COUNT":"JOINED"} /></div>
                <div className="value accent">{readOnly?view.holdings.length:dmy(client.joined)}</div>
                <div className="sub">{readOnly?(vi?"Cổ phiếu trong danh mục":"Stocks in your portfolio"):`${vi?"Hợp đồng SMA":"SMA contract"} · ${client.accountNo}`}</div>
              </div>
            </div>
          </section>

          <section id="portfolio-performance" className="card kpi-group">
            <div className="card-title">
              <div>
                <h3>{readOnly?(vi?"Hiệu suất đầu tư":"Investment performance"):(vi?"Hiệu suất đầu tư (Modified Dietz)":"Investment performance (Modified Dietz)")}</h3>
                <div className="source-note">{vi ? `Tỷ suất sinh lời thực tế so với chỉ số tham chiếu ${benchLabel(bench)}` : `Actual returns against the ${benchLabel(bench)} benchmark`} · {asOfLabel}</div>
              </div>
            </div>
            <div className="portfolio-kpis kpi-group-5">
              {view.windows.map((x) => (
                <div className="mini-kpi" key={x.key}>
                  <div className="label">{windowLabel[x.key] ?? x.key} {windowMetric[x.key] && <InfoButton metricKey={windowMetric[x.key]} />}</div>
                  <div className={`value ${sgn(x.ret)}`}>{pct(lang, x.ret)}</div>
                  <div className="sub">{benchLabel(bench)}: {pct(lang, x.benchRet)}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <div className="card-title">
              <div>
                <h3>{vi ? "Hiệu suất danh mục so với chỉ số tham chiếu · Gốc 100" : "Portfolio vs benchmark performance · Base 100"}</h3>
                <div className="source-note">{view.chart.labels[0]} → {view.chart.labels[view.chart.labels.length - 1]} · {accounts}</div>
              </div>
              <QuerySelect param="bench" value={bench} label={t("benchmarkLabel")} options={indices.map((i) => ({ value: i.code, label: benchLabel(i.code) }))} />
            </div>
            <PerformanceChart lang={lang} labels={view.chart.labels} nav={view.chart.portfolio} benchmark={view.chart.benchmark} benchmarkLabel={benchLabel(bench)} />
            {!view.hasBenchmark && <p className="source-note">{vi ? "Chưa có dữ liệu chỉ số cho các kỳ này nên không vẽ đường benchmark." : "No index data for these periods, so no benchmark line is drawn."}</p>}
            <div className="performance-table-scroll"><table className="perf-matrix">
              <thead><tr><th>{vi ? "Chỉ tiêu" : "Metric"}</th>{view.windows.map((x) => <th key={x.key}>{x.key === "SI" ? "SI" : x.key}</th>)}</tr></thead>
              <tbody>
                <tr><td>{vi ? "Lợi suất (%)" : "Return (%)"}</td>{view.windows.map((x) => <td key={x.key} className={sgn(x.ret)}>{pct(lang, x.ret)}</td>)}</tr>
                <tr><td>{vi ? "Lãi/lỗ (tỷ VND)" : "P/L (VND bn)"}</td>{view.windows.map((x) => <td key={x.key} className={sgn(x.pl)}>{x.pl === null ? "—" : `${x.pl >= 0 ? "+" : "−"}${(Math.abs(x.pl) / 1e9).toLocaleString(vi ? "vi-VN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</td>)}</tr>
                <tr><td>{benchLabel(bench)}</td>{view.windows.map((x) => <td key={x.key} className={sgn(x.benchRet)}>{pct(lang, x.benchRet)}</td>)}</tr>
              </tbody>
            </table></div>
            <p className="source-note">{vi ? "Return theo Modified Dietz, nối chuỗi các tháng. Lãi/lỗ = thay đổi NAV trừ dòng vốn ròng. Cửa sổ thiếu dữ liệu để trống." : "Returns use Modified Dietz, chained monthly. P/L = change in NAV less net external flows. Windows without enough data are left blank."}</p>
          </section>

          <section id="portfolio-holdings" className="card">
            <div className="card-title"><div><h3>{t("sectionHoldings")}</h3><div className="source-note">{vi ? `${view.holdings.length} mã · kỳ ${monthLabel(view.asOf)} · tỷ trọng theo giá trị cổ phiếu` : `${view.holdings.length} names · ${monthLabel(view.asOf)} · weights by equity value`}</div></div></div>
            <HoldingsTable rows={view.holdings.map((h) => ({ symbol: h.symbol, name: h.name, weight: h.weight, quantity: h.quantity, price: h.price, marketValue: h.marketValue }))} />
          </section>

          <section className="card">
            <div className="card-title">
              <div><h3>{vi ? "Lịch sử giao dịch MUA / BÁN" : "Trade history BUY / SELL"}</h3><div className="source-note">{vi ? "Giao dịch chứng khoán nhập từ sao kê tháng." : "Security transactions entered from monthly statements."}</div></div>
              {months.length > 0 && <QuerySelect param="month" value={month} label={vi ? "Khoảng thời gian" : "Period"} options={[{ value: "all", label: vi ? "Tất cả" : "All" }, ...months.map((m) => ({ value: m, label: m }))]} />}
            </div>
            {trades.length === 0 ? <p>{vi ? "Chưa có giao dịch chứng khoán nào." : "No security transactions yet."}</p> : (
              <div className="master-table-wrap">
                <table className="master-table">
                  <thead><tr><th>#</th><th>{vi ? "Ngày giao dịch" : "Trade date"}</th><th>{vi ? "Mã" : "Ticker"}</th><th>{vi ? "Loại" : "Side"}</th><th className="num">{vi ? "Khối lượng" : "Quantity"}</th><th className="num">{vi ? "Giá khớp" : "Price"}</th><th className="num">{vi ? "Giá trị giao dịch" : "Value"}</th></tr></thead>
                  <tbody>
                    {trades.map((x, i) => (
                      <tr key={`${x.smaId}-${x.date}-${i}`}>
                        <td>{i + 1}</td><td>{x.date.split("-").reverse().join("/")}</td><td><b>{x.symbol}</b></td><td>{x.side}</td>
                        <td className="num">{x.quantity.toLocaleString("vi-VN")}</td><td className="num">{x.price.toLocaleString("vi-VN")}</td><td className="num">{bn(lang, x.value, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <RiskAnalytics key={`${client.id}|${view.scope}`} readOnly={readOnly} risk={view.risk} lang={lang} nav={latest.nav} benchmark={benchLabel(bench)} />

          <section id="portfolio-cashflows" className="card contribution-section">
            <div className="card-title"><div><h3>{readOnly?(vi?"Góp vốn & rút vốn":"Contributions & withdrawals"):"Contribution / Withdrawal"}</h3><div className="source-note">{vi ? "Từ khi tham gia · VND" : "Since inception · VND"}</div></div></div>
            <div className="contribution-split-grid">
              <div className="contribution-details">
                <div className="portfolio-kpis contribution-kpis">
                  <div className="mini-kpi"><div className="label">{vi ? "Tổng góp vốn" : "Cumulative contribution"}</div><div className="value">{bn(lang, cumContribution)}</div></div>
                  <div className="mini-kpi"><div className="label">{vi ? "Tổng rút vốn" : "Cumulative withdrawal"}</div><div className="value">{bn(lang, cumWithdrawal)}</div></div>
                  <div className="mini-kpi"><div className="label">{vi ? "Dòng vốn ròng" : "Net external flow"}</div><div className="value accent">{bn(lang, cumContribution - cumWithdrawal)}</div></div>
                </div>
                {flows.length === 0 ? <p>{vi ? "Chưa có dòng vốn nào." : "No external flows yet."}</p> : (
                  <div className="master-table-wrap">
                    <table className="master-table contribution-table">
                      <thead><tr><th>{vi ? "Ngày" : "Date"}</th><th>{vi ? "Loại giao dịch" : "Flow type"}</th><th className="num">{vi ? "Số tiền (VND)" : "Amount (VND)"}</th></tr></thead>
                      <tbody>{flows.map((f, i) => (
                        <tr key={`${f.smaId}-${f.date}-${i}`}><td>{dmy(f.date)}</td><td className={f.type === "Withdrawal" ? "neg" : ""}>{f.type === "Contribution" ? (vi ? "Góp vốn" : "Contribution") : (vi ? "Rút vốn" : "Withdrawal")}</td><td className="num">{num(lang, f.amount)}</td></tr>
                      ))}</tbody>
                      <tfoot><tr><td colSpan={2}>{vi ? "Tổng cộng dòng vốn ròng" : "Total net external flow"}</td><td className="num">{num(lang, cumContribution - cumWithdrawal)}</td></tr></tfoot>
                    </table>
                  </div>
                )}
              </div>
              <ContributionChart flows={flows} lang={lang} />
            </div>
          </section>

          <section className="card">
            <div className="card-title"><div><h3>{vi ? "Lịch sử theo tháng" : "Monthly history"}</h3><div className="source-note">{vi ? "Excel Tracking + snapshot đã lưu · tỷ VND" : "Excel Tracking + saved snapshots · VND bn"}</div></div></div>
            <HistoryTable lang={lang} rows={view.history} />
          </section>
        </>
      )}
      <ClientReports key={client.id} clientId={client.id} clientName={client.name} readOnly={readOnly} reports={reports} defaultMonth={new Date().toISOString().slice(0,7)} lang={lang} />
    </>
  );
}
