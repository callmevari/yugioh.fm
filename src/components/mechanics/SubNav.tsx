"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";

const TABS = [
  { href: "/mechanics/stars", key: "mechanics.nav.stars" },
  { href: "/mechanics/terrain", key: "mechanics.nav.terrain" },
  { href: "/mechanics/magic", key: "mechanics.nav.magic" },
];

export function SubNav() {
  const path = usePathname();
  return (
    <nav aria-label={tr("mechanics.nav.label")} className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="inline-flex gap-1 rounded-xl border border-line bg-panel/60 p-1">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cx(
              "flex min-h-9 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-all duration-150",
              path === t.href ? "bg-white/[0.1] text-fg shadow-sm" : "text-muted hover:text-fg",
            )}
          >
            {tr(t.key)}
          </Link>
        ))}
      </div>
    </nav>
  );
}
