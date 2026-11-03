import { redirect } from "next/navigation";
import { requireUserPage } from "@/lib/auth";
export default async function Home() {
  const user=await requireUserPage();redirect(user.role==="admin"?"/overview":"/portfolio");
}
