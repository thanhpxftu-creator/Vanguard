import type { Metadata } from "next";
import "./globals.css";
import { getLang, getTheme } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Danh mục đầu tư",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const theme = await getTheme();
  return (
    <html lang={lang} data-theme={theme}>
      <body>{children}</body>
    </html>
  );
}
