import { requireAdminPage } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { listClients } from "@/lib/clients";
import { listClientAccounts } from "@/lib/client-accounts";
import { ClientAccounts } from "@/components/accounts/ClientAccounts";
export const dynamic="force-dynamic";
export default async function AccountsPage() {
  await requireAdminPage();
  const [lang,accounts,clients]=await Promise.all([getLang(),listClientAccounts(),listClients()]);
  return <ClientAccounts lang={lang} accounts={accounts} clients={clients.map(c=>({id:c.id,name:c.name,accountNo:c.accountNo}))} />;
}
