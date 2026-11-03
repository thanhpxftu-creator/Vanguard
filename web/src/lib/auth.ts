import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "./db";
import { readSessionToken, SESSION_COOKIE } from "./session";
import { getSessionUser } from "./session-user";
import type { AccessUser } from "./permissions";
export { canViewClient } from "./permissions";
export type CurrentUser = AccessUser;

// Authorization always uses current DB role, owner and revocation version.
export async function getCurrentUser(): Promise<CurrentUser|null> {
  const payload=readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return getSessionUser(payload);
}
export async function requireUserPage():Promise<CurrentUser> {
  const user=await getCurrentUser();if(!user)redirect("/login");return user;
}
export async function requireAdminPage():Promise<CurrentUser> {
  const user=await requireUserPage();if(user.role!=="admin")redirect("/portfolio");return user;
}
export async function requireAdminApi():Promise<CurrentUser|null> {
  const user=await getCurrentUser();return user?.role==="admin"?user:null;
}
export async function canReadSma(user:CurrentUser|null,smaId:string):Promise<boolean> {
  if(!user)return false;if(user.role==="admin")return true;
  const rows=await query("select 1 from app.smas where id=$1 and client_id=$2",[smaId,user.clientId]);return rows.length>0;
}

// Chỉ mở hồ sơ cổ phiếu thuộc SMA của Client đang đăng nhập.
export async function canReadStock(user: CurrentUser | null, symbol: string): Promise<boolean> {
  if (!user) return false;
  if (user.role === "admin") return true;
  const rows = await query(`select 1 from app.smas s where s.client_id=$1 and (
    $2=any(s.tickers) or exists(select 1 from jsonb_array_elements(s.opening_positions) p where p->>'symbol'=$2)
    or exists(select 1 from app.period_positions p where p.sma_id=s.id and p.symbol=$2)
    or exists(select 1 from app.period_trades t where t.sma_id=s.id and t.symbol=$2)) limit 1`, [user.clientId, symbol]);
  return rows.length > 0;
}
