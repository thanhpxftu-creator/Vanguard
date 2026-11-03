import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "./lib/session-user";
import { readSessionToken, SESSION_COOKIE } from "./lib/session";

// Chặn mọi trang và API khi chưa có phiên hợp lệ. Quyền admin được kiểm tra ở server
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = pathname === "/login" || pathname === "/api/auth/login" || pathname === "/api/auth/logout";
  const session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session && !isPublic) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // Default deny all protected mutations for customers, including future routes/actions.
  if(!isPublic&&!['GET','HEAD','OPTIONS'].includes(request.method)) {
    const user=await getSessionUser(session);
    if(!user)return NextResponse.json({error:"Phiên đăng nhập không còn hợp lệ"},{status:401});
    if(user.role!=="admin")return NextResponse.json({error:"Tài khoản Client chỉ có quyền xem"},{status:403});
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
