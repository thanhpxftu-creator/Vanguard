"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { makeT, type MessageKey } from "@/lib/i18n/messages";
import { LANG_COOKIE, THEME_COOKIE, type Lang } from "@/lib/i18n/constants";
import { ShellContext } from "./context";
import { MethodDrawer } from "./MethodDrawer";
import type { AccessUser } from "@/lib/permissions";
import { StockDrawer } from "./StockDrawer";

const TABS: Array<{ href: string; key: MessageKey }> = [
  { href: "/overview", key: "tabOverview" },
  { href: "/portfolio", key: "tabPortfolio" },
  { href: "/stocks", key: "tabStocks" },
  { href: "/input", key: "tabInput" },
  { href: "/accounts", key: "tabAccounts" },
];

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function InternalShell({ lang, children, user }: { lang: Lang; children: React.ReactNode;user:AccessUser }) {
  const t = makeT(lang);
  const isAdmin=user.role==="admin";
  const pathname = usePathname();
  const router = useRouter();
  const profile=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const close=(event:PointerEvent)=>{if(profile.current&&!profile.current.contains(event.target as Node))profile.current.open=false;};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"&&profile.current?.open){profile.current.open=false;profile.current.querySelector("summary")?.focus();}};
    document.addEventListener("pointerdown",close);document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape);};
  },[]);
  const [dictKey, setDictKey] = useState<string | null | undefined>(undefined);
  const [stockSymbol, setStockSymbol] = useState<string | null>(null);

  const openDictionary = useCallback((key?: string) => setDictKey(key ?? null), []);
  const openStock = useCallback((symbol: string) => setStockSymbol(symbol), []);
  const ctx = useMemo(() => ({ lang, isAdmin, openDictionary, openStock }), [lang, isAdmin, openDictionary, openStock]);

  function switchLang(next: Lang) {
    setCookie(LANG_COOKIE, next);
    router.refresh();
  }

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    setCookie(THEME_COOKIE, next);
    router.refresh();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <ShellContext.Provider value={ctx}>
      <div className={`app-shell ${isAdmin?"admin-shell":"client-shell"}`}>
        <header className="app-header workspace-header">
          <div className="workspace-header-inner">
            {isAdmin ? <nav className="workspace-primary-nav" aria-label={lang==="vi"?"Điều hướng chính":"Main navigation"}>
              {TABS.map(tab=><Link key={tab.href} href={tab.href} aria-current={pathname.startsWith(tab.href)?"page":undefined} className={pathname.startsWith(tab.href)?"active":""}>{t(tab.key)}</Link>)}
            </nav> : <Link className="client-home-link" href="/portfolio" aria-label={lang==="vi"?"Danh mục / SMA":"Portfolio / SMA"}>
              <span className="portal-mark" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M5 17V12M12 17V7M19 17V4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" /></svg></span>
              <span>{lang==="vi"?"Danh mục / SMA":"Portfolio / SMA"}</span>
            </Link>}
            <div className="header-actions workspace-tools">
              <button className="ghost-btn method-top-btn" onClick={()=>openDictionary()} aria-label={t("methodTop")} title={t("methodTop")}>
                <span className="tool-symbol" aria-hidden="true">ⓘ</span><span className="toolbar-label">{t("methodTop")}</span>
              </button>
              <div className="segmented" aria-label={lang==="vi"?"Ngôn ngữ":"Language"}>
                <button className={lang==="vi"?"active":""} aria-pressed={lang==="vi"} onClick={()=>switchLang("vi")}>VI</button>
                <button className={lang==="en"?"active":""} aria-pressed={lang==="en"} onClick={()=>switchLang("en")}>EN</button>
              </div>
              <button className="ghost-btn theme-tool" onClick={toggleTheme} aria-label={t("theme")} title={t("theme")}><span aria-hidden="true">◐</span></button>
              <details ref={profile} className="profile-menu">
                <summary aria-label={lang==="vi"?"Tài khoản của bạn":"Your account"}>
                  <span className="profile-avatar" aria-hidden="true">{user.email.slice(0,1).toUpperCase()}</span>
                  <span className="profile-short-name">{user.email.split("@")[0]}</span><span className="profile-chevron" aria-hidden="true">⌄</span>
                </summary>
                <div className="profile-popover">
                  <span className="profile-caption">{lang==="vi"?"Đang đăng nhập":"Signed in as"}</span><strong>{user.email}</strong>
                  <span className="profile-access">{isAdmin?"Admin":lang==="vi"?"Quyền chỉ xem":"Read-only access"}</span>
                  <button className="ghost-btn" onClick={logout}>{t("logout")}</button>
                </div>
              </details>
            </div>
          </div>
        </header>

        <main>{children}</main>

        <footer>
          <span>{isAdmin?t("footer"):lang==="vi"?"Thông tin danh mục theo kỳ sao kê.":"Portfolio information by statement period."}</span>
        </footer>
      </div>

      <StockDrawer symbol={stockSymbol} onClose={() => setStockSymbol(null)} />
      <MethodDrawer initialKey={dictKey} onClose={() => setDictKey(undefined)} />
    </ShellContext.Provider>
  );
}
