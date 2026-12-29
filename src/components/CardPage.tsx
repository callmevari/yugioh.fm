"use client";

import Link from "next/link";
import { useState } from "react";
import { tr, useLocale } from "@/i18n";
import { CARD_COUNT, cardPath, getCard, isMonster, pad3 } from "@/lib/cards";
import { equipsForMonster, monstersForEquip, partnersOf, recipesFor } from "@/lib/fusions";
import { cardStars } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import type { BoardZone, Card } from "@/lib/types";
import { CardFace } from "./CardFace";
import { CardRules } from "./CardRules";
import { StarBadge } from "./rules-ui";
import { Button } from "./ui";

/** Rows shown before "show more": enough to be useful, small enough to keep 722 pages light. */
const FIRST = 40;
const ZONE_NAME: Record<BoardZone, string> = { hand: "HAND", field: "FIELD", magic: "MAGIC & TRAP", enemy: "ENEMY FIELD" };

/** A related card as a real link to its own page. */
function CardRef({ card }: { card: Card }) {
  return (
    <Link href={cardPath(card)} className="group/ref flex min-w-0 flex-1 items-baseline gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-white/[0.05]">
      <span className="truncate text-[13px] text-fg/90 group-hover/ref:text-fg group-hover/ref:underline">{card.name}</span>
      {isMonster(card) ? (
        <span className="ml-auto shrink-0 font-mono text-[11px] tnum text-muted"><span className="text-gold">{card.atk}</span>{" / " + card.def}</span>
      ) : (
        <span className="ml-auto shrink-0 text-[11px] text-muted">{card.type}</span>
      )}
    </Link>
  );
}

function List<T>({ title, items, row, keyOf }: { title: string; items: T[]; row: (item: T) => React.ReactNode; keyOf: (item: T) => string | number }) {
  const [limit, setLimit] = useState(FIRST);
  if (items.length === 0) return null;
  return (
    <section className="rounded-2xl border border-line bg-panel/60 p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">{title} <span className="ml-1 font-mono text-xs font-normal tnum text-muted">{items.length}</span></h2>
        {items.length > limit && <span className="text-[11px] text-faint">{tr("cardPage.showing", { shown: limit, total: items.length })}</span>}
      </div>
      <ul className="grid gap-x-4 sm:grid-cols-2">
        {items.slice(0, limit).map((it) => <li key={keyOf(it)} className="flex min-w-0 items-center gap-1 border-b border-line/60">{row(it)}</li>)}
      </ul>
      {items.length > limit && (
        <div className="mt-3 text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 120)}>{tr("cardPage.more") + " (" + (items.length - limit) + ")"}</Button>
        </div>
      )}
    </section>
  );
}

/** The page of one card: everything the side sheet shows, at an address of its own. */
export function CardPage({ id }: { id: number }) {
  const card = getCard(id);
  const locale = useLocale((s) => s.locale);
  const notify = useUi((s) => s.notify);
  const monster = isMonster(card);
  const recipes = [...recipesFor(id)].sort((x, y) => getCard(x[0]).atk + getCard(x[1]).atk - (getCard(y[0]).atk + getCard(y[1]).atk));
  const partners = [...partnersOf(id)].sort((x, y) => getCard(y.result).atk - getCard(x.result).atk || getCard(y.result).def - getCard(x.result).def);
  const equips = (card.type === "Equip" ? [...monstersForEquip(id)].sort((a, b) => getCard(b).atk - getCard(a).atk) : monster ? equipsForMonster(id) : []).map(getCard);

  const toBoard = (zone: BoardZone) => {
    const err = useBoard.getState().add(zone, id);
    notify(err ?? card.name + " → " + ZONE_NAME[zone], err ? "warn" : "ok");
  };
  const facts: [string, string][] = monster
    ? [[tr("detail.facts.type"), card.type], [tr("detail.facts.attribute"), card.attr ?? "—"], [tr("detail.facts.level"), String(card.level)]]
    : [[tr("detail.facts.type"), card.type]];
  facts.push(
    [tr("detail.facts.password"), card.pw ?? "—"],
    [tr("detail.facts.cost"), card.cost >= 999999 ? tr("detail.facts.notBuyable") : card.cost ? card.cost.toLocaleString(locale) : "—"],
  );
  const intro = [
    monster
      ? tr("cardPage.intro.monster", { name: card.name, type: card.type, attr: card.attr ?? "—", level: card.level, atk: card.atk, def: card.def })
      : tr("cardPage.intro.support", { name: card.name, type: card.type }),
    recipes.length === 0 ? tr("cardPage.intro.notMade") : recipes.length === 1 ? tr("cardPage.intro.madeByOne") : tr("cardPage.intro.madeBy", { n: recipes.length }),
    partners.length === 0 ? tr("cardPage.intro.notUsed") : partners.length === 1 ? tr("cardPage.intro.usedInOne") : tr("cardPage.intro.usedIn", { n: partners.length }),
  ].join(" ");
  const prev = id > 1 ? getCard(id - 1) : null, next = id < CARD_COUNT ? getCard(id + 1) : null;

  return (
    <article data-card-page={id} className="mx-auto max-w-5xl space-y-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
        <Link href="/cards/" className="hover:text-fg hover:underline">{tr("cardPage.breadcrumb")}</Link>
        <span className="text-faint">/</span>
        <span className="truncate text-fg/80">{card.name}</span>
      </nav>

      <header className="grid gap-5 rounded-2xl border border-line bg-panel/60 p-5 sm:grid-cols-[200px_minmax(0,1fr)]">
        <div className="mx-auto w-44 sm:w-full"><CardFace card={card} /></div>
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted">{tr("cardPage.number", { n: pad3(card.id), total: CARD_COUNT })}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{card.name}</h1>
          {monster && (
            <p className="mt-2 font-mono text-lg tnum">
              <span className="text-faint">ATK </span><span className="font-semibold text-gold">{card.atk}</span>
              <span className="text-faint">{"  DEF "}</span><span className="font-semibold">{card.def}</span>
            </p>
          )}
          {monster && <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">{cardStars(card).map((s, i) => <StarBadge key={s + i} star={s} />)}</p>}
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{intro}</p>
          <dl className="mt-4 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-xs">
            {facts.map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="text-fg/90">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-faint">{tr("cardPage.addTo")}</span>
            <Button variant="outline" onClick={() => toBoard("hand")}>+ Hand</Button>
            {monster && <Button variant="outline" onClick={() => toBoard("field")}>+ Field</Button>}
            {!monster && <Button variant="outline" onClick={() => toBoard("magic")}>{"+ Magic & Trap"}</Button>}
            {monster && <Button variant="outline" onClick={() => toBoard("enemy")}>+ Enemy</Button>}
            {recipes.length > 0 && (
              <Button variant="outline" onClick={() => { useBoard.getState().set({ targetId: id }); notify(tr("detail.targetSet", { name: card.name })); }}>{tr("cardPage.setTarget")}</Button>
            )}
            <Link href="/" className="ml-1 text-xs text-hand hover:underline">{tr("cardPage.openBoard") + " →"}</Link>
          </div>
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl border border-line bg-panel/60"><CardRules card={card} /></div>

      <List
        title={tr("cardPage.recipes", { name: card.name })}
        items={recipes}
        keyOf={([a, b]) => a + "-" + b}
        row={([a, b]) => (<><CardRef card={getCard(a)} /><span className="text-faint">+</span><CardRef card={getCard(b)} /></>)}
      />
      <List
        title={tr("cardPage.partners", { name: card.name })}
        items={partners}
        keyOf={(p) => p.partner}
        row={(p) => (<><CardRef card={getCard(p.partner)} /><span className="text-faint">→</span><CardRef card={getCard(p.result)} /></>)}
      />
      <List
        title={tr(card.type === "Equip" ? "cardPage.equipsEquip" : "cardPage.equipsMonster", { name: card.name })}
        items={equips}
        keyOf={(c) => c.id}
        row={(c) => <CardRef card={c} />}
      />

      <nav className="flex items-center justify-between gap-3 pt-2 text-xs">
        {prev ? <Link href={cardPath(prev)} className="min-w-0 truncate text-muted hover:text-fg hover:underline">{"← " + tr("cardPage.prev") + ": " + prev.name}</Link> : <span />}
        <Link href="/cards/" className="shrink-0 text-muted hover:text-fg hover:underline">{tr("cardPage.all")}</Link>
        {next ? <Link href={cardPath(next)} className="min-w-0 truncate text-right text-muted hover:text-fg hover:underline">{tr("cardPage.next") + ": " + next.name + " →"}</Link> : <span />}
      </nav>
    </article>
  );
}
