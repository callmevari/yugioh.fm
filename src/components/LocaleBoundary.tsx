"use client";

import { useEffect } from "react";
import { LOCALE_STORAGE_KEY, isLocale, tr, useLocale, type Locale } from "@/i18n";

/** First visit: the saved choice, else the browser language when it is one we support. */
function initialLocale(): Locale | null {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch { /* storage unavailable */ }
  const nav = navigator.language.slice(0, 2).toLowerCase();
  return isLocale(nav) ? nav : null;
}

/**
 * Re-mounts everything below it when the language changes, so plain tr() calls anywhere
 * pick up the new language. The server always renders Spanish; the saved language is applied
 * right after hydration to keep server and client markup identical.
 */
export function LocaleBoundary({ children }: { children: React.ReactNode }) {
  const locale = useLocale((s) => s.locale);
  useEffect(() => {
    const first = initialLocale();
    if (first && first !== useLocale.getState().locale) useLocale.setState({ locale: first });
  }, []);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return <div key={locale} className="contents">{children}</div>;
}

/** Translated text for server components: <T k="footer.note" />. */
export function T({ k, vars }: { k: string; vars?: Record<string, string | number> }) {
  useLocale((s) => s.locale);
  return <>{tr(k, vars)}</>;
}
