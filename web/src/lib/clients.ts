// Ghi dữ liệu INPUT DATA: hồ sơ Client, SMA và snapshot sao kê tháng. Mọi quy tắc nghiệp vụ kiểm tra ở đây.
import { query, withTx } from "./db";
import { DomainError } from "./errors";
import { accountTotals, modifiedDietz, type Flow } from "./engine";
import { isDate, nextMonthEnd, validateStatement } from "./statement-input";

export const ACCOUNT_TYPES = ["Margin", "Cash"] as const;
export const CURRENCIES = ["VND", "USD"] as const;
export const STRATEGIES = ["Value", "Growth", "Balanced", "Other"] as const;
export const SIDES = ["MUA", "BÁN", "QUYỀN"] as const;

const oneOf = <T extends string>(list: readonly T[], v: unknown, label: string): T => {
  if (!list.includes(v as T)) throw new DomainError(`${label} không hợp lệ`);
  return v as T;
};
const text = (v: unknown, label: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) throw new DomainError(`Thiếu ${label}`);
  return s;
};
const amount = (v: unknown, label: string, { min = 0 } = {}) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min) throw new DomainError(`${label} không hợp lệ`);
  return n;
};

// ---------- Đọc danh sách ----------

export type SmaRecord = {
  id: string;
  clientId: string;
  name: string;
  strategy: string;
  marginAllowed: boolean;
  tickers: string[];
  openingPositions: Array<{ symbol: string; quantity: number; price: number }>;
  lastAsOf: string | null;
};

export type ClientRecord = {
  id: string;
  name: string;
  broker: string;
  accountNo: string;
  accountType: string;
  joined: string;
  currency: string;
  benchmark: string;
  smas: SmaRecord[];
};

export async function listClients(clientId?:string): Promise<ClientRecord[]> {
  const clients = await query<{
    id: string; name: string; broker: string; account_no: string; account_type: string;
    joined: string; currency: string; benchmark: string;
  }>(`select id, name, broker, account_no, account_type, joined, currency, benchmark from app.clients where ($1::text is null or id=$1) order by id`,[clientId??null]);
  const smas = await query<{
    id: string; client_id: string; name: string; strategy: string; margin_allowed: boolean;
    tickers: string[]; opening_positions: SmaRecord["openingPositions"]; last_as_of: string | null;
  }>(
    `select s.id, s.client_id, s.name, s.strategy, s.margin_allowed, s.tickers, s.opening_positions,
            (select max(as_of) from app.sma_periods p where p.sma_id = s.id) as last_as_of
       from app.smas s where ($1::text is null or s.client_id=$1) order by s.id`,
    [clientId??null],
  );
  return clients.map((c) => ({
    id: c.id,
    name: c.name,
    broker: c.broker,
    accountNo: c.account_no,
    accountType: c.account_type,
    joined: c.joined,
    currency: c.currency,
    benchmark: c.benchmark,
    smas: smas
      .filter((s) => s.client_id === c.id)
      .map((s) => ({
        id: s.id,
        clientId: s.client_id,
        name: s.name,
        strategy: s.strategy,
        marginAllowed: s.margin_allowed,
        tickers: s.tickers,
        openingPositions: s.opening_positions,
        lastAsOf: s.last_as_of,
      })),
  }));
}

// ---------- Client và SMA ----------

export type SmaInput = {
  name: string;
  strategy: string;
  marginAllowed: boolean;
  tickers?: string[];
  openingPositions?: Array<{ symbol: string; quantity: number; price: number }>;
};

export type ClientInput = {
  name: string;
  broker: string;
  accountNo: string;
  accountType: string;
  joined: string;
  currency: string;
  benchmark: string;
};

async function checkTickers(symbols: string[]) {
  const unique = new Set(symbols);
  if (unique.size !== symbols.length) throw new DomainError("Có mã cổ phiếu bị trùng");
  if (unique.size === 0) return;
  const known = await query<{ symbol: string }>("select symbol from app.stocks where symbol = any($1)", [[...unique]]);
  const missing = [...unique].filter((s) => !known.some((k) => k.symbol === s));
  if (missing.length) throw new DomainError(`Mã không có trong Stock Master: ${missing.join(", ")}`);
}

async function cleanSma(input: SmaInput) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new DomainError("Thiếu thông tin SMA");
  if (input.openingPositions !== undefined && !Array.isArray(input.openingPositions)) throw new DomainError("Vị thế khởi tạo không hợp lệ");
  if (input.tickers !== undefined && (!Array.isArray(input.tickers) || input.tickers.some(s => typeof s !== "string"))) throw new DomainError("Danh sách mã không hợp lệ");
  if (typeof input.marginAllowed !== "boolean") throw new DomainError("Cho phép margin phải là bật/tắt");
  const positions = (input.openingPositions ?? []).map((p) => ({
    symbol: text(p.symbol, "mã cổ phiếu"),
    quantity: amount(p.quantity, `Số lượng ${p.symbol}`),
    price: amount(p.price, `Giá ${p.symbol}`),
  }));
  await checkTickers(positions.map(p => p.symbol));
  const tickers = [...new Set([...(input.tickers ?? []), ...positions.map((p) => p.symbol)])];
  await checkTickers(tickers);
  return {
    name: text(input.name, "tên SMA"),
    strategy: oneOf(STRATEGIES, input.strategy, "Strategy"),
    marginAllowed: input.marginAllowed !== false,
    tickers,
    positions,
  };
}

async function checkBenchmark(code: string) {
  const rows = await query("select 1 from app.indices where code = $1", [code]);
  if (!rows.length) throw new DomainError("Benchmark không tồn tại");
}

function cleanClient(client: ClientInput) {
  if (!client || typeof client !== "object" || Array.isArray(client)) throw new DomainError("Thiếu hồ sơ khách hàng");
  return {
    name: text(client.name, "tên khách hàng"),
    broker: text(client.broker, "công ty chứng khoán"),
    accountNo: text(client.accountNo, "số tài khoản"),
    accountType: oneOf(ACCOUNT_TYPES, client.accountType, "Loại tài khoản"),
    currency: oneOf(CURRENCIES, client.currency, "Đơn vị tiền"),
    joined: isDate(client.joined) ? client.joined : (() => { throw new DomainError("Ngày mở không hợp lệ"); })(),
    benchmark: client.benchmark,
  };
}

// Client ID sinh một lần: C001, C002...; SMA ID của SMA thêm sau: <ClientID>-SMA02...
export async function createClient(client: ClientInput, sma: SmaInput): Promise<{ clientId: string; smaId: string }> {
  const clean = cleanClient(client);
  await checkBenchmark(clean.benchmark);
  const s = await cleanSma(sma);

  return withTx(async (db) => {
    await db.query("lock table app.clients in share row exclusive mode");
    const dup = await db.query("select 1 from app.clients where account_no = $1 and broker = $2", [clean.accountNo, clean.broker]);
    if (dup.rowCount) throw new DomainError("Tài khoản này đã có hồ sơ", 409);
    const max = await db.query<{ n: number | null }>("select max(substring(id from '\\d+')::int) as n from app.clients");
    const clientId = `C${String((max.rows[0].n ?? 0) + 1).padStart(3, "0")}`;
    const smaId = `${clientId}-SMA01`;
    await db.query(
      `insert into app.clients (id, name, broker, account_no, account_type, joined, currency, benchmark)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [clientId, clean.name, clean.broker, clean.accountNo, clean.accountType, clean.joined, clean.currency, clean.benchmark],
    );
    await insertSma(db, smaId, clientId, s);
    return { clientId, smaId };
  });
}

type Db = { query: (text: string, params?: unknown[]) => Promise<unknown> };

async function insertSma(db: Db, smaId: string, clientId: string, s: Awaited<ReturnType<typeof cleanSma>>) {
  await db.query(
    `insert into app.smas (id, client_id, name, strategy, margin_allowed, tickers, opening_positions)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [smaId, clientId, s.name, s.strategy, s.marginAllowed, s.tickers, JSON.stringify(s.positions)],
  );
}

// Thêm một SMA mới cho Client đã có
export async function addSma(clientId: string, sma: SmaInput): Promise<string> {
  const s = await cleanSma(sma);
  return withTx(async (db) => {
    await db.query("lock table app.smas in share row exclusive mode");
    const exists = await db.query("select 1 from app.clients where id = $1", [clientId]);
    if (!exists.rowCount) throw new DomainError("Không tìm thấy khách hàng", 404);
    const max = await db.query<{ n: number | null }>(
      "select max(substring(id from 'SMA(\\d+)$')::int) as n from app.smas where client_id = $1 and id like $2",
      [clientId, `${clientId}-SMA%`],
    );
    const count = await db.query<{ n: number }>("select count(*)::int as n from app.smas where client_id = $1", [clientId]);
    const smaId = `${clientId}-SMA${String(Math.max(max.rows[0].n ?? 0, count.rows[0].n) + 1).padStart(2, "0")}`;
    await insertSma(db, smaId, clientId, s);
    return smaId;
  });
}

export async function updateSma(smaId: string, sma: SmaInput) {
  const s = await cleanSma(sma);
  const res = await query(
    `update app.smas set name = $2, strategy = $3, margin_allowed = $4, tickers = $5, opening_positions = $6
      where id = $1 returning id`,
    [smaId, s.name, s.strategy, s.marginAllowed, s.tickers, JSON.stringify(s.positions)],
  );
  if (!res.length) throw new DomainError("Không tìm thấy SMA", 404);
}

// Sửa hồ sơ Client đã lưu. Benchmark nằm ở cấp Client, không khai báo lặp ở từng SMA.
export async function updateClient(clientId: string, client: ClientInput, smaChange?: { id?: string; input: SmaInput }): Promise<{ smaId?: string }> {
  const clean = cleanClient(client);
  const sma = smaChange ? await cleanSma(smaChange.input) : undefined;
  await checkBenchmark(clean.benchmark);
  return withTx(async (db) => {
    await db.query("lock table app.clients in share row exclusive mode");
    const currency = await db.query<{ currency: string; has_periods: boolean }>(
      "select currency,exists(select 1 from app.smas s join app.sma_periods p on p.sma_id=s.id where s.client_id=c.id) as has_periods from app.clients c where id=$1", [clientId]);
    if (currency.rows[0]?.has_periods && currency.rows[0].currency !== clean.currency) throw new DomainError("Không đổi đơn vị tiền khi đã có sao kê; cần quy đổi dữ liệu trước", 409);
    const dup = await db.query("select 1 from app.clients where account_no = $1 and broker = $2 and id <> $3", [
      clean.accountNo,
      clean.broker,
      clientId,
    ]);
    if (dup.rowCount) throw new DomainError("Tài khoản này đã có hồ sơ", 409);
    const res = await db.query(
      `update app.clients set name = $2, broker = $3, account_no = $4, account_type = $5, joined = $6, currency = $7, benchmark = $8
        where id = $1`,
      [clientId, clean.name, clean.broker, clean.accountNo, clean.accountType, clean.joined, clean.currency, clean.benchmark],
    );
    if (!res.rowCount) throw new DomainError("Không tìm thấy khách hàng", 404);
    if (!sma || !smaChange) return {};
    if (smaChange.id) {
      const updated = await db.query(`update app.smas set name=$3,strategy=$4,margin_allowed=$5,tickers=$6,opening_positions=$7
        where id=$1 and client_id=$2 returning id`,
        [smaChange.id,clientId,sma.name,sma.strategy,sma.marginAllowed,sma.tickers,JSON.stringify(sma.positions)]);
      if (!updated.rowCount) throw new DomainError("Không tìm thấy SMA của khách hàng này", 404);
      return { smaId: smaChange.id };
    }
    await db.query("lock table app.smas in share row exclusive mode");
    const max = await db.query<{ n: number }>("select coalesce(max(substring(id from 'SMA([0-9]+)$')::int),0)::int as n from app.smas where client_id=$1", [clientId]);
    const count = await db.query<{ n: number }>("select count(*)::int as n from app.smas where client_id=$1", [clientId]);
    const smaId = `${clientId}-SMA${String(Math.max(max.rows[0].n,count.rows[0].n)+1).padStart(2,"0")}`;
    await insertSma(db,smaId,clientId,sma);
    return { smaId };
  });
}

// Xoá hẳn Client kèm SMA và mọi kỳ sao kê (period_* xoá theo cascade của sma_periods)
export async function deleteClient(clientId: string): Promise<{ smas: number; periods: number }> {
  return withTx(async (db) => {
    const exists = await db.query("select 1 from app.clients where id = $1", [clientId]);
    if (!exists.rowCount) throw new DomainError("Không tìm thấy khách hàng", 404);
    const periods = await db.query<{ n: number }>(
      "select count(*)::int as n from app.sma_periods where sma_id in (select id from app.smas where client_id = $1)",
      [clientId],
    );
    const smas = await db.query("delete from app.smas where client_id = $1", [clientId]);
    await db.query("delete from app.clients where id = $1", [clientId]);
    return { smas: smas.rowCount ?? 0, periods: periods.rows[0].n };
  });
}

// Xoá một kỳ sao kê đã lưu (vị thế, dòng vốn và giao dịch của kỳ xoá theo cascade)
export async function deleteStatement(smaId: string, asOf: string): Promise<{ remaining: number }> {
  if (!isDate(asOf)) throw new DomainError("Ngày báo cáo không hợp lệ");
  return withTx(async (db) => {
    const res = await db.query("delete from app.sma_periods where sma_id = $1 and as_of = $2", [smaId, asOf]);
    if (!res.rowCount) throw new DomainError("Không tìm thấy kỳ sao kê này", 404);
    const count = await db.query<{ n: number }>("select count(*)::int as n from app.sma_periods where sma_id = $1", [smaId]);
    return { remaining: count.rows[0].n };
  });
}

// ---------- Sao kê tháng ----------

export type StatementInput = {
  asOf: string;
  statementName?: string;
  cash: number;
  margin: number;
  beginningNav: number;
  positions: Array<{ symbol: string; quantity: number | null; price: number | null; marketValue?: number }>;
  flows: Array<{ date: string; type: string; amount: number }>;
  trades: Array<{ date: string; symbol: string; side: string; quantity: number; price: number }>;
};

export type StatementResult = { aum: number; nav: number; ret: number | null };

// Lưu (hoặc ghi đè) snapshot của một SMA tại một kỳ; AUM, NAV và lợi suất tháng tính ở đây.
export async function saveStatement(smaId: string, input: StatementInput): Promise<StatementResult> {
  const clean = validateStatement(input);
  const { cash, margin, beginningNav, positions: withValue, flows, trades } = clean;
  await checkTickers(withValue.map(p => p.symbol));
  await checkTickers([...new Set(trades.map(t => t.symbol))]);
  if (beginningNav <= 0 && !flows.some(f => f.type === "Contribution")) {
    throw new DomainError("Cần NAV đầu kỳ hoặc góp vốn của kỳ đầu");
  }
  const { aum, nav } = accountTotals(cash, margin, withValue);
  let ret = modifiedDietz(beginningNav, nav, flows, clean.asOf);
  const firstDayZeroBase = beginningNav === 0 && flows.every(f => f.date === clean.asOf);
  if ((ret === null && !firstDayZeroBase) || (ret !== null && !Number.isFinite(ret))) throw new DomainError("Không tính được Modified Dietz; kiểm tra NAV đầu kỳ và dòng vốn");

  await withTx(async (db) => {
    const sma = await db.query<{ margin_allowed: boolean; currency: string }>(
      "select s.margin_allowed,c.currency from app.smas s join app.clients c on c.id=s.client_id where s.id=$1 for update of s", [smaId]);
    if (!sma.rowCount) throw new DomainError("Không tìm thấy SMA", 404);
    if (margin > 0 && !sma.rows[0].margin_allowed) throw new DomainError("SMA này không cho phép margin");
    if (sma.rows[0].currency !== "VND") throw new DomainError("Sao kê hiện hỗ trợ VND; tài khoản ngoại tệ cần quy đổi trước khi nhập");
    const previous = await db.query<{ as_of: string; nav: number }>(
      "select as_of,nav from app.sma_periods where sma_id=$1 and as_of<$2 order by as_of desc limit 1", [smaId, clean.asOf]);
    if (previous.rows[0] && nextMonthEnd(previous.rows[0].as_of) === clean.asOf && Math.abs(previous.rows[0].nav - beginningNav) > 0.01) {
      throw new DomainError("NAV đầu kỳ phải bằng NAV cuối kỳ trước; tải lại sao kê để lấy số mới nhất");
    }
    const old = await db.query<{ source: string; ret: number | null }>(
      "select source,ret from app.sma_periods where sma_id=$1 and as_of=$2", [smaId, clean.asOf]);
    if (old.rows[0] && old.rows[0].ret === null && !previous.rows[0]) ret = null;
    await db.query("delete from app.sma_periods where sma_id = $1 and as_of = $2", [smaId, input.asOf]);
    await db.query(
      `insert into app.sma_periods (sma_id, as_of, statement_name, source, cash, margin, beginning_nav, aum, nav, ret)
       values ($1,$2,$3,'statement',$4,$5,$6,$7,$8,$9)`,
      [smaId, input.asOf, clean.statementName, cash, margin, beginningNav, aum, nav, ret],
    );
    for (const p of withValue) {
      await db.query(
        `insert into app.period_positions (sma_id, as_of, symbol, quantity, price, market_value) values ($1,$2,$3,$4,$5,$6)`,
        [smaId, input.asOf, p.symbol, p.quantity, p.price, p.marketValue],
      );
    }
    for (const f of flows) {
      await db.query(
        `insert into app.period_cash_flows (sma_id, as_of, flow_date, type, amount) values ($1,$2,$3,$4,$5)`,
        [smaId, input.asOf, f.date, f.type, f.amount],
      );
    }
    for (const t of trades) {
      await db.query(
        `insert into app.period_trades (sma_id, as_of, trade_date, symbol, side, quantity, price, value) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [smaId, input.asOf, t.date, t.symbol, t.side, t.quantity, t.price, t.value],
      );
    }
    // Nếu sửa NAV tháng cũ, đồng bộ NAV đầu kỳ và return tháng kế tiếp.
    const next = await db.query<{ as_of: string; nav: number }>(
      "select as_of,nav from app.sma_periods where sma_id=$1 and as_of=$2", [smaId, nextMonthEnd(clean.asOf)]);
    if (next.rows[0]) {
      const nextFlows = await db.query<{ flow_date: string; type: Flow["type"]; amount: number }>(
        "select flow_date,type,amount from app.period_cash_flows where sma_id=$1 and as_of=$2", [smaId, next.rows[0].as_of]);
      const nextRet = modifiedDietz(nav, next.rows[0].nav, nextFlows.rows.map(f => ({ date: f.flow_date, type: f.type, amount: f.amount })), next.rows[0].as_of);
      await db.query("update app.sma_periods set beginning_nav=$3,ret=$4,updated_at=now() where sma_id=$1 and as_of=$2",
        [smaId, next.rows[0].as_of, nav, nextRet]);
    }
  });
  return { aum, nav, ret };
}

// ---------- Ngữ cảnh điền sẵn form sao kê ----------

export type StatementContext = {
  sma: { id: string; name: string; clientId: string };
  // Kỳ đã lưu đúng ngày báo cáo này (nếu có)
  period: {
    asOf: string;
    statementName: string | null;
    cash: number;
    margin: number;
    beginningNav: number;
    positions: Array<{ symbol: string; quantity: number | null; price: number | null; marketValue: number }>;
    flows: Flow[];
    trades: Array<{ date: string; symbol: string; side: string; quantity: number; price: number }>;
  } | null;
  // Kỳ gần nhất trước ngày báo cáo: NAV cuối kỳ trước trở thành NAV đầu kỳ này
  previous: { asOf: string; nav: number; positions: Array<{ symbol: string; quantity: number | null; price: number | null; marketValue: number }> } | null;
  openingPositions: Array<{ symbol: string; quantity: number; price: number }>;
  tickers: string[];
};

export async function getStatementContext(smaId: string, asOf: string): Promise<StatementContext> {
  if (!isDate(asOf)) throw new DomainError("Ngày báo cáo không hợp lệ");
  const smas = await query<{ id: string; name: string; client_id: string; tickers: string[]; opening_positions: StatementContext["openingPositions"] }>(
    "select id, name, client_id, tickers, opening_positions from app.smas where id = $1",
    [smaId],
  );
  if (!smas[0]) throw new DomainError("Không tìm thấy SMA", 404);

  const positionsOf = (as: string) =>
    query<{ symbol: string; quantity: number | null; price: number | null; marketValue: number }>(
      'select symbol, quantity, price, market_value as "marketValue" from app.period_positions where sma_id = $1 and as_of = $2 order by market_value desc',
      [smaId, as],
    );

  const cur = await query<{ as_of: string; statement_name: string | null; cash: number; margin: number; beginning_nav: number }>(
    "select as_of, statement_name, cash, margin, beginning_nav from app.sma_periods where sma_id = $1 and as_of = $2",
    [smaId, asOf],
  );
  let period: StatementContext["period"] = null;
  if (cur[0]) {
    const [positions, flows, trades] = await Promise.all([
      positionsOf(asOf),
      query<{ flow_date: string; type: Flow["type"]; amount: number }>(
        "select flow_date, type, amount from app.period_cash_flows where sma_id = $1 and as_of = $2 order by flow_date, id",
        [smaId, asOf],
      ),
      query<{ trade_date: string; symbol: string; side: string; quantity: number; price: number }>(
        "select trade_date, symbol, side, quantity, price from app.period_trades where sma_id = $1 and as_of = $2 order by trade_date, id",
        [smaId, asOf],
      ),
    ]);
    period = {
      asOf,
      statementName: cur[0].statement_name,
      cash: cur[0].cash,
      margin: cur[0].margin,
      beginningNav: cur[0].beginning_nav,
      positions,
      flows: flows.map((f) => ({ date: f.flow_date, type: f.type, amount: f.amount })),
      trades: trades.map((t) => ({ date: t.trade_date, symbol: t.symbol, side: t.side, quantity: t.quantity, price: t.price })),
    };
  }

  const prev = await query<{ as_of: string; nav: number }>(
    "select as_of, nav from app.sma_periods where sma_id = $1 and as_of < $2 order by as_of desc limit 1",
    [smaId, asOf],
  );
  return {
    sma: { id: smas[0].id, name: smas[0].name, clientId: smas[0].client_id },
    period,
    previous: prev[0] ? { asOf: prev[0].as_of, nav: prev[0].nav, positions: await positionsOf(prev[0].as_of) } : null,
    openingPositions: smas[0].opening_positions,
    tickers: smas[0].tickers,
  };
}
