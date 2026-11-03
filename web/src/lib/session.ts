import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionPayload = { uid: number; exp: number; version:number };

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET chưa được đặt");
  return value;
}

function sign(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

export function createSessionToken(uid: number, version=0): string {
  const payload: SessionPayload = { uid, exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS, version };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

// Dùng được cả trong proxy (chỉ kiểm tra chữ ký và hạn) lẫn trong route handler
export function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts=token.split(".");
  if(parts.length!==2)return null;
  const [body,signature]=parts;if(!body||!signature)return null;
  const expected=Buffer.from(sign(body));const given=Buffer.from(signature);
  if(expected.length!==given.length||!timingSafeEqual(expected,given))return null;
  try {
    const payload=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));
    if(!payload||!Number.isInteger(payload.uid)||payload.uid<=0||!Number.isFinite(payload.exp)||payload.exp*1000<=Date.now())return null;
    const version=payload.version===undefined?0:payload.version;
    if(!Number.isInteger(version)||version<0)return null;
    return {uid:payload.uid,exp:payload.exp,version};
  } catch {return null;}
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE_SECONDS,
  secure: process.env.COOKIE_SECURE === "true",
};
