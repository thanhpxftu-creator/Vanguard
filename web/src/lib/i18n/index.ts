import { cookies } from "next/headers";
import { LANG_COOKIE, THEME_COOKIE, type Lang } from "./constants";

export type { Lang } from "./constants";
export { LANG_COOKIE, THEME_COOKIE } from "./constants";

// Chỉ dùng trong server component / layout
export async function getLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return value === "en" ? "en" : "vi";
}

export async function getTheme(): Promise<"light" | "dark"> {
  return (await cookies()).get(THEME_COOKIE)?.value === "dark" ? "dark" : "light";
}
