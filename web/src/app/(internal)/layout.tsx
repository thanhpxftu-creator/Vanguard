import { requireUserPage } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { InternalShell } from "@/components/shell/InternalShell";

// Shared authenticated shell; every page separately enforces its allowed role.
export default async function InternalLayout({ children }: { children: React.ReactNode }) {
  const user=await requireUserPage();
  const lang = await getLang();
  return <InternalShell lang={lang} user={user}>{children}</InternalShell>;
}
