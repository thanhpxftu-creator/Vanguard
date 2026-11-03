// Production HTTP regression tests. Only run through check-logic.ts --access.
import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import { spawn,type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { randomBytes } from "node:crypto";
import { migrate } from "../src/lib/migrate";
import { query,pool } from "../src/lib/db";
import { createClient } from "../src/lib/clients";
import { createClientAccount } from "../src/lib/client-accounts";
import { saveClientReport } from "../src/lib/reports";
if(!new URL(process.env.DATABASE_URL!).pathname.startsWith("/vanguard_logic_"))throw new Error("HTTP access tests require an isolated database");
let server:ChildProcess;let base="";let adminCookie="";let output="";
const password=randomBytes(18).toString("base64url");
const pdf=Buffer.from("%PDF-1.7\nAccess test fixture\n%%EOF");
const fixture:{clientId:string;smaId:string;accountId:number;reportId:string;cookie:string;name:string}[]=[];
const call=(path:string,cookie:string,method="GET",data?:unknown)=>fetch(base+path,{method,redirect:"manual",headers:{cookie,...(data===undefined?{}:{"content-type":"application/json"})},...(data===undefined?{}:{body:JSON.stringify(data)})});
async function login(email:string,pass=password){const res=await call("/api/auth/login","","POST",{email,password:pass});assert.equal(res.status,200);return res.headers.get("set-cookie")!.split(";")[0];}
before(async()=>{
  await migrate();
  await query("insert into app.indices(code,name_vi,name_en,sort_order) values('VNINDEX','VN-Index','VN-Index',1)");
  await query("insert into app.stocks(symbol,company_name,sort_order) values('HTTPA','HTTP A',1),('HTTPB','HTTP B',2),('HTTPC','HTTP outside',3)");
  for(let i=0;i<2;i++){
    const name=`HTTP ACCESS CLIENT ${i}`;
    const c=await createClient({name,broker:"HTTP TEST",accountNo:String(i),accountType:"Cash",joined:"2026-01-01",currency:"VND",benchmark:"VNINDEX"},{name:`SMA ${i}`,strategy:"Value",marginAllowed:false,tickers:[i===0?"HTTPA":"HTTPB"],openingPositions:[]});
    const user=await createClientAccount({email:`reader-${i}@example.invalid`,password,clientId:c.clientId});
    const report=await saveClientReport(c.clientId,"2026-01","report.pdf",pdf);
    fixture.push({...c,accountId:user.id,reportId:report.id,cookie:"",name});
  }
  const port=await new Promise<number>((resolve,reject)=>{const s=createServer();s.on("error",reject);s.listen(0,"127.0.0.1",()=>{const address=s.address();const port=typeof address==="object"&&address?address.port:0;s.close(()=>resolve(port));});});
  base=`http://127.0.0.1:${port}`;
  server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(port)],{env:{...process.env,NODE_ENV:"production",AUTH_SECRET:randomBytes(32).toString("hex"),ADMIN_EMAIL:"http-admin@example.invalid",ADMIN_PASSWORD:password},stdio:["ignore","pipe","pipe"]});
  server.stdout?.on("data",data=>{output+=data.toString();});server.stderr?.on("data",data=>{output+=data.toString();});
  const deadline=Date.now()+45000;
  while(true){try{const res=await fetch(base+"/login");if(res.status===200)break;}catch{}if(Date.now()>deadline)throw new Error(`Test server did not start: ${output.slice(-1500)}`);await new Promise(r=>setTimeout(r,200));}
  adminCookie=await login("http-admin@example.invalid");for(let i=0;i<2;i++)fixture[i].cookie=await login(`reader-${i}@example.invalid`);
});
after(async()=>{if(server&&server.exitCode===null){const done=new Promise<void>(resolve=>server.once("exit",()=>resolve()));server.kill("SIGTERM");await done;}await pool.end();});

test("HTTP production: Client đọc đúng SMA/PDF; chặn URL chéo và các trang admin",async()=>{
  for(const [own,other]of [[fixture[0],fixture[1]],[fixture[1],fixture[0]]]){
    const response=await call("/portfolio",own.cookie);assert.equal(response.status,200);const html=await response.text();assert(html.includes(own.name));assert(!html.includes(other.name));assert(!html.includes(other.smaId));
    for(const path of ["/overview","/input","/stocks","/accounts"]){const blocked=await call(path,own.cookie);assert([303,307,308].includes(blocked.status));assert(!(await blocked.text()).includes(other.name));}
    for(const path of [`/portfolio?client=${other.clientId}`,`/portfolio?sma=${other.smaId}`,`/portfolio?client=${own.clientId}&client=${other.clientId}`]){const blocked=await call(path,own.cookie);assert.equal(blocked.status,404);assert(!(await blocked.text()).includes(other.name));}
    const rsc=await fetch(base+`/portfolio?client=${other.clientId}&_rsc=access-test`,{headers:{cookie:own.cookie,RSC:"1"}});assert(!(await rsc.text()).includes(other.name));
    assert.equal((await call(`/api/smas/${own.smaId}/statement?asOf=2026-01-31`,own.cookie)).status,200);
    assert.equal((await call(`/api/smas/${other.smaId}/statement?asOf=2026-01-31`,own.cookie)).status,403);
    const ownPdf=await call(`/api/clients/${own.clientId}/reports/${own.reportId}`,own.cookie);assert.equal(ownPdf.status,200);assert.equal(ownPdf.headers.get("cache-control"),"private, no-store");assert.deepEqual(Buffer.from(await ownPdf.arrayBuffer()),pdf);
    assert.equal((await call(`/api/clients/${other.clientId}/reports`,own.cookie)).status,403);
    assert.equal((await call(`/api/clients/${other.clientId}/reports/${other.reportId}`,own.cookie)).status,403);
    assert.equal((await call(`/api/clients/${own.clientId}/reports/${other.reportId}`,own.cookie)).status,404);
    assert.equal((await call("/api/accounts",own.cookie)).status,403);assert.equal((await call("/api/stocks/HTTPC",own.cookie)).status,403);
  }
});
test("HTTP production: khách mở hồ sơ thuộc SMA, chặn mã ngoài quyền và PATCH", async () => {
  assert.equal((await call("/api/stocks/HTTPA", "")).status, 401);
  for (let i=0;i<2;i++) {
    const own = i===0 ? "HTTPA" : "HTTPB", other = i===0 ? "HTTPB" : "HTTPA";
    const response = await call(`/api/stocks/${own.toLowerCase()}`, fixture[i].cookie);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    const data = await response.json();
    assert.equal(data.record.Stock, own); assert(Array.isArray(data.history));
    for (const symbol of [other, "HTTPC", "MISSING"])
      assert.equal((await call(`/api/stocks/${symbol}`, fixture[i].cookie)).status, 403);
    assert.equal((await call(`/api/stocks/${own}`, fixture[i].cookie, "PATCH", { forecasts: { "Target price": 50000 } })).status, 403);
  }
  assert.equal((await call("/api/stocks/HTTPC", adminCookie)).status, 200);
  assert.equal((await call("/api/stocks/MISSING", adminCookie)).status, 404);
  const response = await call("/api/stocks/HTTPA", adminCookie, "PATCH", {
    sortOrder:1,symbol:"HTTPA",industry:null,pm2510:false,strategy1:false,strategy2:false,strategy3:false,categorize:null,materialization:null,
    forecasts:{"Target price":40000,"NPAT (2026A)":-100,"ROA (2026F)":0.153,"EPS (2027F)":2500}
  });
  assert.equal(response.status,200);
  const data=await (await call("/api/stocks/HTTPA",fixture[0].cookie)).json();
  assert.equal(data.record["Target price"],40000);assert.equal(data.record["NPAT (2026A)"],-100);assert.equal(data.record["ROA (2026F)"],0.153);
});

test("HTTP production: mọi API ghi bị từ chối, không nâng quyền hoặc đổi Client",async()=>{
  const snapshot=async()=>JSON.stringify(await query(`select
    (select jsonb_agg(to_jsonb(u) order by u.id) from app.users u) as users,
    (select jsonb_agg(to_jsonb(c) order by c.id) from app.clients c) as clients,
    (select jsonb_agg(to_jsonb(s) order by s.id) from app.smas s) as smas,
    (select jsonb_agg(jsonb_build_object('id',r.id,'hash',md5(r.content),'updated',r.updated_at) order by r.id) from app.client_reports r) as reports,
    (select jsonb_agg(to_jsonb(s) order by s.symbol) from app.stocks s) as stocks,
    (select jsonb_agg(to_jsonb(f) order by f.symbol,f.period) from app.stock_fundamentals f) as fundamentals`));
  const before=await snapshot();
  for(const own of fixture){
    const methods:[string,string][]=[['POST','/portfolio'],['POST','/api/future-route-not-implemented'],['POST','/api/clients'],['PATCH',`/api/clients/${own.clientId}`],['DELETE',`/api/clients/${own.clientId}`],['POST',`/api/clients/${own.clientId}/smas`],['PATCH',`/api/smas/${own.smaId}`],['PUT',`/api/smas/${own.smaId}/statement`],['DELETE',`/api/smas/${own.smaId}/statement?asOf=2026-01-31`],['PATCH','/api/stocks/MBB'],['POST','/api/accounts'],['PATCH',`/api/accounts/${own.accountId}`],['POST',`/api/clients/${own.clientId}/reports`],['DELETE',`/api/clients/${own.clientId}/reports/${own.reportId}`]];
    for(const [method,path]of methods)assert.equal((await call(path,own.cookie,method,{role:"admin",clientId:fixture[1].clientId,password:"Attempted-change-123",isActive:true})).status,403,`${method} ${path}`);
  }
  assert.equal(await snapshot(),before);
});
test("HTTP production: đổi Client, mật khẩu hoặc khoá đều thu hồi phiên cũ",async()=>{
  const user=await createClientAccount({email:"revoked@example.invalid",password,clientId:fixture[0].clientId});
  let cookie=await login(user.email);
  const update=(data:unknown)=>call(`/api/accounts/${user.id}`,adminCookie,"PATCH",data);
  assert.equal((await update({clientId:fixture[1].clientId,isActive:true})).status,200);
  assert.equal((await call(`/api/clients/${fixture[0].clientId}/reports`,cookie)).status,403);
  cookie=await login(user.email);assert.equal((await call(`/api/clients/${fixture[1].clientId}/reports`,cookie)).status,200);
  assert.equal((await call(`/api/clients/${fixture[0].clientId}/reports`,cookie)).status,403);
  const nextPassword=randomBytes(18).toString("base64url");assert.equal((await update({clientId:fixture[1].clientId,isActive:true,password:nextPassword})).status,200);
  assert.equal((await call(`/api/clients/${fixture[1].clientId}/reports`,cookie)).status,403);
  assert.equal((await call("/api/auth/login","","POST",{email:user.email,password})).status,401);
  cookie=await login(user.email,nextPassword);assert.equal((await update({clientId:fixture[1].clientId,isActive:false})).status,200);
  assert.equal((await call(`/api/clients/${fixture[1].clientId}/reports`,cookie)).status,403);
  assert.equal((await call("/api/auth/login","","POST",{email:user.email,password:nextPassword})).status,401);
  assert.equal((await call("/login",cookie)).status,200);
  // Re-enabling does not resurrect the previously revoked session.
  assert.equal((await update({clientId:fixture[1].clientId,isActive:true})).status,200);
  assert.equal((await call(`/api/clients/${fixture[1].clientId}/reports`,cookie)).status,403);
});
test("HTTP production: cookie bị sửa và request không đăng nhập không được đọc file",async()=>{
  const path=`/api/clients/${fixture[0].clientId}/reports/${fixture[0].reportId}`;
  assert.equal((await call(path,"")).status,401);
  assert.equal((await call(path,fixture[0].cookie+"tampered")).status,401);
  for(const path of ["/overview","/input","/stocks","/accounts"])assert.equal((await call(path,adminCookie)).status,200);
});
