import type { Lang } from "./i18n";
import { CATEGORY_EN, CATEGORY_VI, INDUSTRY_VI, MATERIAL_EN, MATERIAL_VI } from "./data/labels";

// Dịch giá trị phân loại từ tiếng Anh (lưu trong DB) sang tiếng Việt khi lang = vi
export function localizeField(field: string, value: unknown, lang: Lang): string {
  if (value === null || value === undefined || value === "") return "—";
  const v = String(value);
  if (lang === "vi") {
    if (field === "Industry") return INDUSTRY_VI[v] ?? v;
    if (field === "Categorize") return CATEGORY_VI[v] ?? v;
    if (field === "Materialization") return MATERIAL_VI[v] ?? v;
    return v;
  }
  if (field === "Categorize") return CATEGORY_EN[v] ?? v;
  if (field === "Materialization") return MATERIAL_EN[v] ?? v;
  return v;
}
