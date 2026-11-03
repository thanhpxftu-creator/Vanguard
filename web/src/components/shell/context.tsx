"use client";

import { createContext, useContext } from "react";
import type { Lang } from "@/lib/i18n";

export type ShellContextValue = {
  lang: Lang;
  isAdmin:boolean;
  openDictionary: (key?: string) => void;
  openStock: (symbol: string) => void;
};

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell(): ShellContextValue {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell phải dùng trong InternalShell");
  return ctx;
}
