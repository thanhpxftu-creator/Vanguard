import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const rows = await query<{ id: number; password_hash: string;role:string;client_id:string|null;is_active:boolean;session_version:number }>(
    "select id,password_hash,role,client_id,is_active,session_version from app.users where email = $1",
    [email],
  );
  const user = rows[0];
  if (!user || !user.is_active || (user.role==="customer"&&!user.client_id) || !(await verifyPassword(password, user.password_hash))) {
    return NextResponse.json({ error: "Email hoặc mật khẩu không đúng" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true,redirectTo:user.role==="admin"?"/overview":"/portfolio" });
  res.cookies.set(SESSION_COOKIE, createSessionToken(user.id,user.session_version), SESSION_COOKIE_OPTIONS);
  return res;
}
