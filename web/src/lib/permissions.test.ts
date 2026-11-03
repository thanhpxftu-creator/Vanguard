import test from "node:test";
import assert from "node:assert/strict";
import { canViewClient,type AccessUser } from "./permissions";
import { createSessionToken,readSessionToken } from "./session";
import { createHmac } from "node:crypto";

test("Client chỉ được đọc đúng ID được gán; admin được đọc mọi Client",()=>{
  const a:AccessUser={id:1,email:"a@example.invalid",role:"customer",clientId:"C001"};
  const admin:AccessUser={id:2,email:"admin@example.invalid",role:"admin",clientId:null};
  assert.equal(canViewClient(a,"C001"),true);for(const id of ["C002","C001-other","","c001"])assert.equal(canViewClient(a,id),false);
  assert.equal(canViewClient(null,"C001"),false);assert.equal(canViewClient(admin,"C002"),true);
});
test("Phiên ký xác nhận user/version; từ chối sửa token, payload sai và hết hạn",()=>{
  process.env.AUTH_SECRET="unit-test-only-session-secret";
  const token=createSessionToken(12,3);assert.equal(readSessionToken(token)?.uid,12);assert.equal(readSessionToken(token)?.version,3);
  assert.equal(readSessionToken(token+".extra"),null);assert.equal(readSessionToken(token.slice(0,-1)+"!"),null);
  const signed=(body:string)=>`${Buffer.from(body).toString("base64url")}.${createHmac("sha256",process.env.AUTH_SECRET!).update(Buffer.from(body).toString("base64url")).digest("base64url")}`;
  for(const payload of ["not-json",JSON.stringify({uid:1,exp:0}),JSON.stringify({uid:-1,exp:Date.now()}),JSON.stringify({uid:1,exp:Date.now(),version:-1})])assert.equal(readSessionToken(signed(payload)),null);
  assert.equal(readSessionToken(signed(JSON.stringify({uid:1,exp:Date.now()/1000+60})))?.version,0);
});
