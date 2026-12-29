"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_LABEL, LOCALE_NAME, tr, useLocale } from "@/i18n";
import { cx } from "@/lib/hooks";
import { useHelp } from "./Keyboard";

const NAV: { href: string; key: string; match?: string }[] = [
  { href: "/", key: "header.nav.board" },
  { href: "/cards", key: "header.nav.cards" },
  { href: "/lab", key: "header.nav.lab" },
  { href: "/mechanics/stars", key: "header.nav.mechanics", match: "/mechanics" },
];

function LanguageSwitch() {
  const locale = useLocale((s) => s.locale);
  const setLocale = useLocale((s) => s.setLocale);
  return (
    <div role="group" aria-label={tr("header.language")} className="flex shrink-0 items-center rounded-lg border border-line bg-white/[0.03] p-0.5">
      {LOCALES.map((l) => (
        <button
          key={l}
          data-locale={l}
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          title={LOCALE_NAME[l]}
          lang={l}
          className={cx(
            "min-h-7 rounded-md px-2 text-[11px] font-semibold tracking-wide transition-colors",
            locale === l ? "bg-white/[0.12] text-fg" : "text-muted hover:text-fg",
          )}
        >
          {LOCALE_LABEL[l]}
        </button>
      ))}
    </div>
  );
}

/** The game logo from public/brand/logo.png when it is there; our own mark and name otherwise. */
function Logo() {
  const [missing, setMissing] = useState(false);
  if (!missing) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img data-logo src="/brand/logo.png" alt="Yu-Gi-Oh! Forbidden Memories" width={38} height={38} draggable={false} onError={() => setMissing(true)} className="h-[38px] w-[38px]" />;
  }
  return (
    <>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="9" cy="12" r="6.25" stroke="#7c8cff" strokeWidth="1.5" />
        <circle cx="15" cy="12" r="6.25" stroke="#45d19a" strokeWidth="1.5" />
        <path d="M12 6.5a6.25 6.25 0 0 1 0 11 6.25 6.25 0 0 1 0-11Z" fill="#f0c869" fillOpacity=".9" />
      </svg>
      <span className="hidden text-[15px] font-semibold tracking-tight min-[520px]:inline">Forbidden Memories</span>
    </>
  );
}

export function Header() {
  const path = usePathname();
  useLocale((s) => s.locale);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" aria-label="ForbiddenMemories.net" className="flex shrink-0 items-center gap-2.5">
          <Logo />
        </Link>
        <nav className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto sm:ml-4 sm:gap-1">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.match ?? n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors sm:px-3 sm:py-1.5",
                  active ? "bg-white/[0.08] text-fg" : "text-muted hover:text-fg",
                )}
              >
                {tr(n.key)}
              </Link>
            );
          })}
        </nav>
        <button
          data-key-help-button
          onClick={() => useHelp.setState((s) => ({ open: !s.open }))}
          title={tr("keys.open") + " (?)"}
          aria-label={tr("keys.open")}
          className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2 text-[11px] font-medium text-muted transition-colors hover:text-fg md:inline-flex"
        >
          <svg width="15" height="12" viewBox="0 0 15 12" fill="none" aria-hidden><rect x=".6" y=".6" width="13.8" height="10.8" rx="2.2" stroke="currentColor" strokeWidth="1.2" /><path d="M3.5 4h.01M6 4h.01M8.5 4h.01M11 4h.01M4.5 8h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
          <kbd className="font-mono">?</kbd>
        </button>
        <LanguageSwitch />
      </div>
    </header>
  );
}
