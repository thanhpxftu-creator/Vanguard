// Run via npm run test:integration: the runner creates and drops an isolated database.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pool, query } from "../src/lib/db";
import { migrate } from "../src/lib/migrate";
import { createClient, updateClient, saveStatement, getStatementContext, deleteStatement, type StatementInput, type ClientInput } from "../src/lib/clients";
import { updateStockMetadata, getStock } from "../src/lib/stocks";
import { saveClientReport, getClientReport, listClientReports, deleteClientReport } from "../src/lib/reports";
import { createClientAccount,updateClientAccount,listClientAccounts } from "../src/lib/client-accounts";
import { verifyPassword } from "../src/lib/password";
import { deleteClient } from "../src/lib/clients";
import { loadIndexValues } from "../src/lib/market";

if (!new URL(process.env.DATABASE_URL!).pathname.startsWith("/vanguard_logic_")) throw new Error("Integration checks require the isolated test database");
const profile: ClientInput = { name: "Logic test", broker: "TEST", accountNo: "1", accountType: "Cash", joined: "2026-01-01", currency: "VND", benchmark: "VNINDEX" };
const sma = { name: "Test SMA", strategy: "Value", marginAllowed: false, tickers: ["MBB"], openingPositions: [{ symbol: "MBB", quantity: 10, price: 10 }] };
let sequence = 0;
const make = (change = {}) => createClient({ ...profile, accountNo: String(++sequence), ...change }, sma);
const statement = (asOf: string, cash: number, beginningNav: number): StatementInput => ({ asOf, cash, margin: 0, beginningNav, positions: [], flows: [], trades: [] });
const seed = () => execFileSync(process.execPath, ["--import", "tsx", "scripts/seed.ts"], { env: process.env, stdio: "pipe" });
before(async () => { await migrate(); seed(); });
after(async () => { await pool.end(); });

test("Lưu lại Excel không mất vị thế, AUM hoặc baseline lợi suất", async () => {
  const [row] = await query<{ sma_id: string }>("select sma_id from app.sma_periods order by as_of limit 1");
  const context = await getStatementContext(row.sma_id, "2025-09-30");
  const p = context.period!;
  const input = { ...p, statementName: p.statementName ?? undefined };
  const original = await query("select aum,nav,ret from app.sma_periods where sma_id=$1 and as_of=$2", [row.sma_id,p.asOf]);
  for (let i=0;i<2;i++) {
    await saveStatement(row.sma_id,input);
    assert.deepEqual(await query("select aum,nav,ret from app.sma_periods where sma_id=$1 and as_of=$2", [row.sma_id,p.asOf]),original);
    assert.deepEqual((await getStatementContext(row.sma_id,p.asOf)).period!.positions,p.positions);
  }
});
test("Sao kê không ghi đè vị thế khởi tạo; kỳ trước trống không hồi sinh cổ phiếu", async () => {
  const { smaId } = await make();
  await saveStatement(smaId,statement("2026-01-31",100,100));
  const next = await getStatementContext(smaId,"2026-02-28"); assert.deepEqual(next.previous!.positions,[]);
  await deleteStatement(smaId,"2026-01-31");
  const reset = await getStatementContext(smaId,"2026-02-28");
  assert.equal(reset.previous,null);assert.deepEqual(reset.openingPositions,sma.openingPositions);
});
test("Góp vốn đúng ngày chốt vẫn lưu được snapshot đầu, lợi suất để trống", async () => {
  const { smaId } = await make();
  const result = await saveStatement(smaId,{...statement("2026-01-31",100,0),flows:[{date:"2026-01-31",type:"Contribution",amount:100}]});
  assert.equal(result.nav,100);assert.equal(result.ret,null);
});
test("Rút hết tiền: lưu NAV=0 và return=0", async () => {
  const { smaId } = await make();
  const result = await saveStatement(smaId,{...statement("2026-01-31",0,100),flows:[{date:"2026-01-31",type:"Withdrawal",amount:100}]});
  assert.equal(result.nav,0);assert.equal(result.ret,0);
});
test("Sửa NAV tháng cũ cập nhật NAV đầu kỳ và return tháng kế tiếp", async () => {
  const { smaId } = await make();
  await saveStatement(smaId,statement("2026-01-31",100,100));
  await saveStatement(smaId,statement("2026-02-28",110,100));
  await saveStatement(smaId,statement("2026-01-31",120,100));
  const [next] = await query<{ beginning_nav:number;ret:number }>("select beginning_nav,ret from app.sma_periods where sma_id=$1 and as_of='2026-02-28'",[smaId]);
  assert.equal(next.beginning_nav,120);assert(Math.abs(next.ret-(110/120-1))<1e-8);
  await assert.rejects(saveStatement(smaId,statement("2026-02-28",110,100)),/NAV đầu kỳ/);
});
test("Chặn margin trái cấu hình, ngoại tệ và đổi nhãn tiền tệ trên dữ liệu đã nhập", async () => {
  const { smaId,clientId } = await make();
  await assert.rejects(saveStatement(smaId,{...statement("2026-01-31",100,100),margin:10}),/không cho phép margin/);
  await saveStatement(smaId,statement("2026-01-31",100,100));
  await assert.rejects(updateClient(clientId,{...profile,accountNo:String(sequence),currency:"USD"}),/Không đổi đơn vị tiền/);
  const usd = await make({ currency:"USD" });
  await assert.rejects(saveStatement(usd.smaId,statement("2026-01-31",100,100)),/hỗ trợ VND/);
});
test("Sửa Client và SMA có cùng transaction, lỗi SMA không lưu nửa hồ sơ", async () => {
  const { smaId,clientId } = await make();
  await assert.rejects(updateClient(clientId,{...profile,name:"Should rollback",accountNo:String(sequence)},{id:"MISSING",input:sma}),/Không tìm thấy SMA/);
  const [client] = await query<{ name:string }>("select name from app.clients where id=$1",[clientId]);assert.equal(client.name,profile.name);
  const result = await updateClient(clientId,{...profile,name:"Updated",accountNo:String(sequence)},{id:smaId,input:{...sma,name:"Updated SMA"}});
  assert.equal(result.smaId,smaId);
  const added = await updateClient(clientId,{...profile,accountNo:String(sequence)},{input:sma});assert.match(added.smaId!,/SMA02$/);
});
test("Hai yêu cầu tạo cùng tài khoản không tạo bản trùng", async () => {
  const same = { ...profile,accountNo:"concurrent" };
  const results = await Promise.allSettled([createClient(same,sma),createClient(same,sma)]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
});
test("Benchmark lấy được phiên trước cuối tháng rơi vào cuối tuần", async () => {
  await query("insert into app.index_daily(index_code,trade_date,value) values('VNINDEX','2026-10-30',100),('VNINDEX','2026-11-02',110)");
  const values = await loadIndexValues("VNINDEX","2026-10-31");assert.equal(values.get("2026-10-30"),100);
});
test("Báo cáo PDF: lưu theo Client/tháng, thay thế có xác nhận và cascade khi xoá Client", async () => {
  const a=await make(),b=await make();const first=Buffer.from("%PDF-1.7\nfirst fixture\n%%EOF");const second=Buffer.from("%PDF-1.7\nreplacement fixture\n%%EOF");
  const report=await saveClientReport(a.clientId,"2026-10","Báo cáo.pdf",first);
  assert.equal((await listClientReports(a.clientId)).length,1);assert.equal((await listClientReports(b.clientId)).length,0);
  assert.deepEqual((await getClientReport(a.clientId,report.id)).content,first);
  await assert.rejects(getClientReport(b.clientId,report.id),/Không tìm thấy/);
  await assert.rejects(deleteClientReport(b.clientId,report.id),/Không tìm thấy/);
  await assert.rejects(saveClientReport(a.clientId,"2026-10","replacement.pdf",second),/đã có báo cáo/);
  assert.deepEqual((await getClientReport(a.clientId,report.id)).content,first);
  const replaced=await saveClientReport(a.clientId,"2026-10","replacement.pdf",second,true);
  assert.equal(replaced.id,report.id);assert.notEqual(replaced.uploadedAt,report.uploadedAt);
  assert.deepEqual((await getClientReport(a.clientId,report.id)).content,second);
  const old=await saveClientReport(a.clientId,"2026-09","old.pdf",first);
  assert.deepEqual((await listClientReports(a.clientId)).map(r=>r.month),["2026-10","2026-09"]);
  await deleteClientReport(a.clientId,old.id);assert.equal((await listClientReports(a.clientId)).length,1);
  await deleteClient(a.clientId);assert.equal((await listClientReports(a.clientId)).length,0);
  await assert.rejects(saveClientReport(a.clientId,"2026-10","report.pdf",first),/Không tìm thấy khách hàng/);
});
test("Tài khoản Client luôn chỉ xem, đổi quyền thu hồi phiên và không sửa được admin",async()=>{
  const a=await make(),b=await make();
  const account=await createClientAccount({email:"  Reader@Example.invalid ",password:"Test-only-pass-123",clientId:a.clientId,role:"admin"});
  const [row]=await query<{role:string;password_hash:string;session_version:number}>("select role,password_hash,session_version from app.users where id=$1",[account.id]);
  assert.equal(account.email,"reader@example.invalid");assert.equal(account.clientId,a.clientId);assert.equal(row.role,"customer");assert(await verifyPassword("Test-only-pass-123",row.password_hash));
  assert(!JSON.stringify(await listClientAccounts()).includes(row.password_hash));
  await updateClientAccount(account.id,{clientId:b.clientId,isActive:false,password:"New-test-only-pass-123",role:"admin"});
  const [updated]=await query<{client_id:string;is_active:boolean;role:string;session_version:number;password_hash:string}>("select client_id,is_active,role,session_version,password_hash from app.users where id=$1",[account.id]);
  assert.equal(updated.client_id,b.clientId);assert.equal(updated.is_active,false);assert.equal(updated.role,"customer");assert.equal(updated.session_version,1);assert(await verifyPassword("New-test-only-pass-123",updated.password_hash));
  const [admin]=await query<{id:number}>("insert into app.users(email,password_hash,role) values('protected-admin@example.invalid','fixture','admin') returning id");
  await assert.rejects(updateClientAccount(admin.id,{clientId:a.clientId,isActive:false}),/Không tìm thấy tài khoản Client/);
  const [stillAdmin]=await query<{role:string;is_active:boolean}>("select role,is_active from app.users where id=$1",[admin.id]);assert.equal(stillAdmin.role,"admin");assert.equal(stillAdmin.is_active,true);
  await deleteClient(b.clientId);assert.equal((await query("select 1 from app.users where id=$1",[account.id])).length,0);
});
test("Forecast lưu đủ trường, tính lại lợi suất; bỏ qua khác xoá và seed không ghi đè", async () => {
  const record = (await getStock("MBB"))!;
  const metadata = { sortOrder: Number(record["No."]), symbol: "MBB", industry: record.Industry,
    pm2510: !!record["PM 25.10"], strategy1: !!record["Strategy 1"], strategy2: !!record["Strategy 2"], strategy3: !!record["Strategy 3"],
    categorize: record.Categorize, materialization: record.Materialization };
  const forecasts = { "Target price": 40000, "Expected dividend per share (2026F)": 1000,
    "DPS (2026F)": 1200, "DPS (2027F)": 0, "Revenue (2026F)": 100000000000, "Revenue (2027F)": 120000000000,
    "NPAT (2026A)": -5000000000, "NPAT (2027A)": 8000000000, "EPS (2026F)": -1500.1234, "EPS (2027F)": 2500,
    "ROA (2026F)": 0.153, "ROA (2027F)": 0.149, "ROE (2026F)": -0.15, "ROE (2027F)": 0.2 };
  const history = await query("select * from app.stock_fundamentals where symbol='MBB' and not is_forecast order by period");
  await query("insert into app.stock_daily(symbol,trade_date,close) values('MBB','2026-10-30',20000) on conflict(symbol,trade_date) do update set close=20000");
  await updateStockMetadata("MBB", { ...metadata, forecasts });
  seed();
  const saved = (await getStock("MBB"))!;
  for (const [key, value] of Object.entries(forecasts)) assert.equal(saved[key], value, key);
  assert.equal(saved["Total expected return"], 1.05);
  assert.deepEqual(await query("select * from app.stock_fundamentals where symbol='MBB' and not is_forecast order by period"), history);
  await updateStockMetadata("MBB", { ...metadata, forecasts: { "Target price": null } });
  assert.equal((await getStock("MBB"))!["Target price"], null);
  assert.equal((await getStock("MBB"))!["EPS (2027F)"], 2500);
  await updateStockMetadata("MBB", metadata);
  assert.equal((await getStock("MBB"))!["EPS (2027F)"], 2500);
  const before = await getStock("MBB");
  await assert.rejects(updateStockMetadata("MBB", { ...metadata, industry: "Should not save", forecasts: { "ROA (2026F)": "15" } }));
  assert.deepEqual(await getStock("MBB"), before);
});

test("Đổi mã giữ liên kết; seed lại không ghi đè chỉnh sửa hay tạo lại mã cũ", async () => {
  const record = (await getStock("MBB"))!;
  await updateStockMetadata("MBB",{sortOrder:999,symbol:"MMBTEST",industry:"Edited industry",pm2510:false,strategy1:false,strategy2:true,strategy3:true,categorize:"Edited",materialization:"Edited"});
  const [left] = await query<{ n:number }>("select count(*)::int n from app.period_positions where symbol='MBB'");assert.equal(left.n,0);
  seed();assert.equal(await getStock("MBB"),null);assert.equal((await getStock("MMBTEST"))!.Industry,"Edited industry");
  assert.equal((await getStock("MMBTEST"))!["Company name"],record["Company name"]);
  // Also verify bootstrapping sample clients after a rename.
  await query("truncate app.clients cascade");seed();
  const [positions] = await query<{ n:number }>("select count(*)::int n from app.period_positions where symbol='MMBTEST'");assert(positions.n>0);
});
