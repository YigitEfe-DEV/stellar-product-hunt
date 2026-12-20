"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";

export type I18n = { lang: Locale; dict: Dictionary };

const I18nContext = createContext<I18n | null>(null);

// Placed in the [lang] layout with the active dictionary only.
export function I18nProvider({ lang, dict, children }: I18n & { children: ReactNode }) {
  return <I18nContext value={{ lang, dict }}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>.");
  return value;
}
