"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { makeT } from "@/lib/i18n/messages";
import type { Lang } from "@/lib/i18n";

export function LoginForm({ lang }: { lang: Lang }) {
  const t = makeT(lang);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(t("loginFailed"));
      return;
    }
    const data=await res.json();
    router.push(data.redirectTo??"/portfolio");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="filter-group" style={{ gap: 10 }}>
      <label>{t("loginEmail")}</label>
      <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label>{t("loginPassword")}</label>
      <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      {error && <div className="neg">{error}</div>}
      <button className="ghost-btn" type="submit" disabled={busy}>{t("loginSubmit")}</button>
    </form>
  );
}
