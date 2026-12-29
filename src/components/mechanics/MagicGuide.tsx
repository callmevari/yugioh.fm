"use client";

import { useMemo, useState } from "react";
import { tr } from "@/i18n";
import { CARDS, isMonster, searchCards } from "@/lib/cards";
import { monstersForEquip } from "@/lib/fusions";
import { CATEGORY_LABEL, effectOf, equipBonus, ritualFor, type EffectCategory } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import { useHydrated } from "@/lib/hooks";
import { CardLine } from "../CardFace";
import { Empty, ZoneChip } from "../ui";

const ORDER: EffectCategory[] = ["equip", "terrain", "destroy", "weaken", "control", "heal", "damage", "trap", "ritual"];
const SUPPORT = CARDS.filter((c) => !isMonster(c));

export function MagicGuide() {
  const [q, setQ] = useState("");
  const openDetail = useUi((s) => s.openDetail);
  const hydrated = useHydrated();
  const hand = useBoard((s) => s.hand);
  const inHand = useMemo(() => new Set(hydrated ? hand.map((c) => c.cardId) : []), [hand, hydrated]);
  const groups = useMemo(() => {
    const list = searchCards(q, SUPPORT);
    return ORDER.map((cat) => ({ cat, cards: list.filter((c) => effectOf(c.id)?.category === cat) })).filter((g) => g.cards.length);
  }, [q]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-line bg-white/[0.03] px-3 transition-colors focus-within:border-hand/60">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0 text-muted" aria-hidden>
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("magicGuide.search.placeholder")} aria-label={tr("magicGuide.search.label")} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint" />
        </label>
        <nav className="flex flex-wrap gap-1.5" aria-label={tr("magicGuide.categories")}>
          {groups.map((g) => (
            <a key={g.cat} href={"#" + g.cat} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-fg">
              {CATEGORY_LABEL[g.cat] + " · " + g.cards.length}
            </a>
          ))}
        </nav>
      </div>

      {groups.length === 0 && <Empty title={tr("magicGuide.empty.title")}>{tr("magicGuide.empty.text")}</Empty>}

      {groups.map((g) => (
        <section key={g.cat} id={g.cat} className="scroll-mt-24 rounded-2xl border border-line bg-panel/60 p-4 sm:p-5">
          <h2 className="text-sm font-semibold">{CATEGORY_LABEL[g.cat]} <span className="ml-1 font-mono text-xs font-normal tnum text-muted">{g.cards.length}</span></h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">{tr("magicGuide.intro." + g.cat)}</p>
          <ul className="mt-3 grid gap-x-4 md:grid-cols-2">
            {g.cards.map((c) => {
              const e = effectOf(c.id)!;
              const ritual = ritualFor(c.id);
              const detail =
                g.cat === "equip" ? tr("magicGuide.equipDetail", { bonus: equipBonus(c.id), count: monstersForEquip(c.id).length })
                : ritual ? "→ " + CARDS[ritual.result - 1].name
                : e.summary;
              return (
                <li key={c.id} className="border-t border-line">
                  <button onClick={() => openDetail(c.id)} className="flex min-h-12 w-full items-center gap-2 rounded-lg px-1.5 py-2 text-left transition-colors hover:bg-white/[0.04]">
                    <CardLine card={c} right={inHand.has(c.id) ? <ZoneChip zone="hand" /> : <span />} />
                    <span className="hidden w-[46%] shrink-0 text-right text-[11px] leading-snug text-muted sm:block">{detail}</span>
                  </button>
                  <p className="px-1.5 pb-2 pl-12 text-[11px] leading-snug text-muted sm:hidden">{detail}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
