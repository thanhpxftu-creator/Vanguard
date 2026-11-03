import { getLang } from "@/lib/i18n";
import { makeT } from "@/lib/i18n/messages";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage() {
  const user=await getCurrentUser();if(user)redirect(user.role==="admin"?"/overview":"/portfolio");
  const lang = await getLang();
  const t = makeT(lang);
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 16 }}>
      <section className="card" style={{ width: "min(380px, 100%)" }}>
        <div className="card-title"><h3>{t("loginTitle")}</h3></div>
        <LoginForm lang={lang} />
      </section>
    </main>
  );
}
