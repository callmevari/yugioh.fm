"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CARDS, cardPath, getCard, isMonster, pad3, rankByQuery, searchCards, sortCards } from "@/lib/cards";
import { equipsForMonster, monstersForEquip, partnersOf, recipesFor } from "@/lib/fusions";
import { tr, useLocale } from "@/i18n";
import { cx } from "@/lib/hooks";
import { useBoard, useUi } from "@/lib/store";
import { STARS as PROMPT_ALL, cardStars as promptStars, chosenStar as promptChosen, starBeats as promptBeats, starLosesTo as promptLoses, starMatchup as promptMatch } from "@/lib/rules";
import type { Card, SortKey } from "@/lib/types";
import { CARDS as ALL_CARDS } from "@/lib/cards";
import { CardFace, CardLine } from "./CardFace";
import { CardRules } from "./CardRules";
import { StarBadge } from "./rules-ui";
import { cardStars } from "@/lib/rules";
import type { BoardZone } from "@/lib/types";
import { Button, Segmented, ZoneChip } from "./ui";

const MONSTERS = CARDS.filter(isMonster);
const SUPPORT_CARDS = CARDS.filter((c) => !isMonster(c));

function Picker() {
  const req = useUi((s) => s.picker)!;
  const close = useUi((s) => s.closePicker);
  const notify = useUi((s) => s.notify);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("atk");
  const [limit, setLimit] = useState(60);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const list = useMemo(
    () => rankByQuery(sortCards(searchCards(query, req.monstersOnly ? MONSTERS : req.supportOnly ? SUPPORT_CARDS : CARDS), sort, sort === "name" ? "asc" : "desc"), query),
    [query, sort, req.monstersOnly, req.supportOnly],
  );

  // Arrow keys move the highlighted row; it follows the scroll and loads more rows when it reaches the end.
  const step = (to: number) => {
    const next = Math.max(0, Math.min(list.length - 1, to));
    if (next >= limit) setLimit(next + 60);
    setActive(next);
  };
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, limit]);
  const onKey = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: active + 8, PageUp: active - 8 };
    if (e.key in keys) {
      e.preventDefault();
      step(keys[e.key]);
    } else if (e.key === "Enter" && list[active]) pick(list[active]);
  };

  const pick = (c: Card) => {
    const err = req.onPick(c.id);
    if (err) return notify(err, "warn");
    if (req.keepOpen) notify(tr("picker.added", { name: c.name }));
    close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[8vh] sm:p-6 sm:pt-[12vh]">
      <div className="absolute inset-0 animate-fade bg-black/60 backdrop-blur-sm" onClick={close} />
      <div role="dialog" aria-modal aria-label={req.title} className="relative flex max-h-[76vh] w-full max-w-xl animate-pop flex-col overflow-hidden rounded-2xl border border-line-strong bg-panel shadow-2xl shadow-black/60">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-muted" aria-hidden>
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={input}
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(60); setActive(0); }}
            onKeyDown={onKey}
            role="combobox"
            aria-expanded
            aria-controls="picker-list"
            aria-activedescendant={list[active] ? "picker-opt-" + list[active].id : undefined}
            placeholder={tr("ui.searchPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-faint"
          />
          <kbd className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint sm:block" title={tr("picker.keysHint")}>↑↓ · ↵ · esc</kbd>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
          <span className="truncate text-xs text-muted">
            <span className="font-medium text-fg">{req.title}</span>
            {req.hint ? " · " + req.hint : ""}
          </span>
          <Segmented
            size="sm"
            label={tr("picker.sort")}
            value={sort}
            onChange={(v) => { setSort(v); setActive(0); }}
            options={[{ value: "atk", label: "ATK" }, { value: "def", label: "DEF" }, { value: "name", label: "A–Z" }]}
          />
        </div>
        <ul ref={listRef} id="picker-list" role="listbox" className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {list.slice(0, limit).map((c, i) => (
            <li key={c.id} role="presentation">
              <button
                id={"picker-opt-" + c.id}
                role="option"
                aria-selected={i === active}
                data-active={i === active}
                tabIndex={-1}
                onClick={() => pick(c)}
                onMouseMove={() => i !== active && setActive(i)}
                className={cx("flex w-full scroll-my-1.5 items-center rounded-lg px-2.5 py-1.5 transition-colors", i === active ? "bg-white/[0.09] ring-1 ring-inset ring-white/15" : "hover:bg-white/[0.04]")}
              >
                <CardLine card={c} />
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">{tr("picker.empty")}</li>}
          {list.length > limit && (
            <li className="p-2 text-center">
              <Button variant="outline" onClick={() => setLimit((l) => l + 120)}>
                {tr("ui.showMore", { n: list.length - limit })}
              </Button>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function Mini({ id, badge }: { id: number; badge?: React.ReactNode }) {
  const open = useUi((s) => s.openDetail);
  const c = getCard(id);
  return (
    <button onClick={() => open(id)} className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-white/[0.06]">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] text-fg/90">{c.name}</span>
        <span className="block font-mono text-[10.5px] tnum text-faint">{isMonster(c) ? c.atk + " / " + c.def : c.type}</span>
      </span>
      {badge}
    </button>
  );
}

function Detail({ id }: { id: number }) {
  const card = getCard(id);
  const close = useUi((s) => s.closeDetail);
  const back = useUi((s) => s.backDetail);
  const previousId = useUi((s) => s.detailHistory.at(-1)?.id);
  const updateView = useUi((s) => s.updateDetailView);
  const notify = useUi((s) => s.notify);
  const add = useBoard((s) => s.add);
  const setBoard = useBoard((s) => s.set);
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const tab = useUi((s) => s.detail?.tab ?? "recipes");
  const limit = useUi((s) => s.detail?.limit ?? 40);
  const showIncompatible = useUi((s) => s.detail?.showIncompatible ?? false);
  const enemy = useBoard((s) => s.enemy);
  const sheet = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const view = useUi.getState().detail;
    if (content.current && view?.id === id) content.current.scrollTop = view.scrollTop;
    sheet.current?.focus({ preventScroll: true });
  }, [id]);

  const owned = useMemo(() => {
    const m = new Map<number, BoardZone>();
    for (const c of enemy) m.set(c.cardId, "enemy");
    for (const c of field) m.set(c.cardId, "field");
    for (const c of hand) m.set(c.cardId, "hand");
    return m;
  }, [hand, field, enemy]);

  const recipes = useMemo(() => {
    const score = ([a, b]: [number, number]) => Number(owned.has(a)) + Number(owned.has(b));
    const cost = ([a, b]: [number, number]) => getCard(a).atk + getCard(b).atk;
    return [...recipesFor(id)].sort((x, y) => score(y) - score(x) || cost(x) - cost(y));
  }, [id, owned]);
  const partners = useMemo(
    () => [...partnersOf(id)].sort((x, y) => getCard(y.result).atk - getCard(x.result).atk || getCard(y.result).def - getCard(x.result).def),
    [id],
  );
  const equips = useMemo(() => {
    if (card.type !== "Equip") return [...equipsForMonster(id)].sort((a, b) => Number(owned.get(b) === "hand") - Number(owned.get(a) === "hand"));
    const yes = monstersForEquip(id);
    const list = showIncompatible ? ALL_CARDS.filter((c) => isMonster(c) && !yes.includes(c.id)).map((c) => c.id) : [...yes];
    return list.sort((a, b) => Number(owned.has(b)) - Number(owned.has(a)) || getCard(b).atk - getCard(a).atk);
  }, [id, card.type, owned, showIncompatible]);

  const toBoard = (zone: BoardZone) => {
    const err = add(zone, id);
    notify(err ?? card.name + " → " + (zone === "enemy" ? "ENEMY FIELD" : zone === "magic" ? "MAGIC & TRAP" : zone.toUpperCase()), err ? "warn" : "ok");
  };
  const zoneBadge = (cid: number) => (owned.has(cid) ? <ZoneChip zone={owned.get(cid)!} /> : null);

  const facts: [string, string][] = isMonster(card)
    ? [
        [tr("detail.facts.type"), card.type],
        [tr("detail.facts.attribute"), card.attr ?? "—"],
        [tr("detail.facts.level"), String(card.level)],
      ]
    : [[tr("detail.facts.type"), card.type]];
  facts.push([tr("detail.facts.password"), card.pw ?? "—"], [tr("detail.facts.cost"), card.cost >= 999999 ? tr("detail.facts.notBuyable") : card.cost ? card.cost.toLocaleString(useLocale.getState().locale) : "—"]);

  const counts = { recipes: recipes.length, partners: partners.length, equips: equips.length };
  const backLabel = previousId === undefined ? null : tr("detail.backTo", { name: getCard(previousId).name });

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 animate-fade bg-black/50 backdrop-blur-[2px]" onClick={close} />
      <aside ref={sheet} tabIndex={-1} role="dialog" aria-modal aria-label={card.name} className="relative flex outline-none h-full w-full max-w-md animate-sheet flex-col border-l border-line-strong bg-panel shadow-2xl shadow-black/60">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3">
          {backLabel && (
            <Button variant="outline" className="min-w-0" onClick={back} title={backLabel}>
              <span aria-hidden>←</span><span className="truncate">{backLabel}</span>
            </Button>
          )}
          <span className="shrink-0 font-mono text-xs text-muted">{"#" + pad3(card.id)}</span>
          <Button className="ml-auto shrink-0" onClick={close} title={tr("detail.closeTitle")}>{tr("detail.close")}</Button>
        </div>
        {/* Save the scroll position before a related-card link can replace this detail. */}
        <div ref={content} onClickCapture={(e) => updateView(id, { scrollTop: e.currentTarget.scrollTop })} className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex gap-4 p-5">
            <div className="w-36 shrink-0"><CardFace card={card} /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold leading-tight tracking-tight">{card.name}</h2>
              {isMonster(card) && (
                <p className="mt-2 font-mono text-sm tnum">
                  <span className="text-faint">ATK </span><span className="font-semibold text-gold">{card.atk}</span>
                  <span className="text-faint">  DEF </span><span className="font-semibold">{card.def}</span>
                </p>
              )}
              {isMonster(card) && (
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {cardStars(card).map((s, i) => <StarBadge key={s + i} star={s} />)}
                </p>
              )}
              <dl className="mt-3 space-y-1.5 text-xs">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right text-fg/90">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 px-5 pb-4">
            <Button variant="outline" onClick={() => toBoard("hand")}>+ Hand</Button>
            {isMonster(card) && <Button variant="outline" onClick={() => toBoard("field")}>+ Field</Button>}
            {!isMonster(card) && <Button variant="outline" onClick={() => toBoard("magic")}>+ Magic & Trap</Button>}
            {isMonster(card) && <Button variant="outline" onClick={() => toBoard("enemy")}>+ Enemy</Button>}
            <Button variant="outline" onClick={() => { setBoard({ targetId: id }); notify(tr("detail.targetSet", { name: card.name })); }}>{tr("detail.setTarget")}</Button>
            <Link data-card-page-link href={cardPath(card)} onClick={close} className="inline-flex items-center rounded-lg px-2 py-1.5 text-xs font-medium text-hand hover:underline">{tr("detail.openPage") + " →"}</Link>
          </div>
          <CardRules card={card} />
          <div className="sticky top-0 z-10 border-y border-line bg-panel/95 px-5 py-2 backdrop-blur">
            <Segmented
              label={tr("detail.section")}
              value={tab}
              onChange={(t) => updateView(id, { tab: t, limit: 40 })}
              options={[
                { value: "recipes", label: tr("detail.tabs.recipes", { n: counts.recipes }) },
                { value: "partners", label: tr("detail.tabs.partners", { n: counts.partners }) },
                { value: "equips", label: tr("detail.tabs." + (card.type === "Equip" ? (showIncompatible ? "incompatible" : "compatible") : "equips"), { n: counts.equips }) },
              ]}
            />
          </div>
          {tab === "equips" && card.type === "Equip" && (
            <div className="px-5 pt-3">
              <Segmented
                size="sm"
                label={tr("detail.compatibility")}
                value={showIncompatible ? "no" : "yes"}
                onChange={(v) => updateView(id, { showIncompatible: v === "no", limit: 40 })}
                options={[{ value: "yes", label: tr("detail.canUse") }, { value: "no", label: tr("detail.cannotUse") }]}
              />
            </div>
          )}
          <ul className="space-y-0.5 p-3">
            {tab === "recipes" && recipes.slice(0, limit).map(([a, b]) => (
              <li key={a + "-" + b} className="flex items-center gap-1 rounded-lg border border-transparent px-1 hover:border-line">
                <Mini id={a} badge={zoneBadge(a)} />
                <span className="text-faint">+</span>
                <Mini id={b} badge={zoneBadge(b)} />
              </li>
            ))}
            {tab === "partners" && partners.slice(0, limit).map((p) => (
              <li key={p.partner} className="flex items-center gap-1 rounded-lg border border-transparent px-1 hover:border-line">
                <Mini id={p.partner} badge={zoneBadge(p.partner)} />
                <span className="text-faint">→</span>
                <Mini id={p.result} />
              </li>
            ))}
            {tab === "equips" && equips.slice(0, limit).map((e) => (
              <li key={e} className={cx("flex", card.type === "Equip" && showIncompatible && "opacity-55")}><Mini id={e} badge={zoneBadge(e)} /></li>
            ))}
            {counts[tab] === 0 && (
              <li className="px-3 py-8 text-center text-xs text-muted">
                {tr("detail.empty." + tab)}
              </li>
            )}
            {counts[tab] > limit && (
              <li className="pt-2 text-center">
                <Button variant="outline" onClick={() => updateView(id, { limit: limit + 200 })}>{tr("ui.showMore", { n: counts[tab] - limit })}</Button>
              </li>
            )}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function Toast() {
  const toast = useUi((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useUi.setState((s) => (s.toast?.id === toast.id ? { toast: null } : s)), 2200);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <div key={toast.id} role="status" className="flex animate-rise items-center gap-2 rounded-full border border-line-strong bg-raised px-4 py-2 text-xs font-medium shadow-xl shadow-black/50">
        <span className={cx("h-1.5 w-1.5 rounded-full", toast.tone === "warn" ? "bg-gold" : "bg-field")} />
        {toast.msg}
      </div>
    </div>
  );
}

/** Asks which of its two guardian stars a monster on FIELD / ENEMY FIELD is using. */
function StarPrompt({ uid }: { uid: string }) {
  const field = useBoard((s) => s.field);
  const enemy = useBoard((s) => s.enemy);
  const close = () => useUi.setState({ starFor: null });
  const hiddenList = useBoard((s) => s.hidden);
  const mine = field.find((c) => c.uid === uid);
  const known = mine ?? enemy.find((c) => c.uid === uid);
  const faceDown = hiddenList.find((c) => c.uid === uid);
  if (!known && !faceDown) return null;
  // A face-down card can show any of the ten stars; a known monster only its own two.
  const options = known ? promptStars(getCard(known.cardId)) : PROMPT_ALL;
  const current = known ? promptChosen(known) : options.find((s) => s === faceDown!.star) ?? null;
  const name = known ? getCard(known.cardId).name : tr("starPrompt.faceDownName");
  // Against my monster: the stars chosen on the enemy field, face-down cards included.
  const rivals = mine
    ? [...enemy.map(promptChosen), ...hiddenList.map((h) => PROMPT_ALL.find((s) => s === h.star) ?? null)].filter((s) => s !== null)
    : field.map(promptChosen).filter((s) => s !== null);
  const choose = (star: string | null) => { useBoard.getState().setStar(uid, star); close(); };
  return (
    <div data-star-prompt className="fixed inset-0 z-[70] grid animate-fade place-items-end bg-black/60 p-3 backdrop-blur-sm sm:place-items-center" onClick={close}>
      {/* Focus goes to the dialog, not to a star: the Enter that picked the card must not pick a star too. */}
      <div ref={(el) => { el?.focus(); }} tabIndex={-1} role="dialog" aria-label={tr("starPrompt.aria")} onClick={(e) => e.stopPropagation()} className="w-full max-w-md animate-pop rounded-2xl border border-line-strong bg-raised p-5 shadow-2xl outline-none">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
          <span className={mine ? "text-field" : "text-enemy"}>{mine ? "Field" : "Enemy field"}</span>
          <span className="text-faint">{tr("starPrompt.subtitle")}</span>
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">{known ? tr("starPrompt.titleKnown", { name }) : tr("starPrompt.titleHidden")}</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {tr(known ? "starPrompt.helpKnown" : "starPrompt.helpHidden")}
        </p>
        <div className={cx("mt-4 grid grid-cols-2 gap-2", !known && "max-h-[52vh] overflow-y-auto pr-1")}>
          {options.map((s, n) => {
            const plus = rivals.filter((r) => promptMatch(s, r) > 0).length, minus = rivals.filter((r) => promptMatch(s, r) < 0).length;
            return (
              <button
                key={s}
                data-star={s}
                onClick={() => choose(s)}
                className={cx(
                  "rounded-xl border p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-fg/40 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold",
                  current === s ? "border-gold/70 bg-gold/[0.08]" : "border-line bg-panel",
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <StarBadge star={s} size="lg" />
                  <kbd className="rounded border border-line-strong px-1.5 font-mono text-[10px] leading-4 text-faint [@media(hover:none)]:hidden">{(n + 1) % 10}</kbd>
                </span>
                <div className="mt-2 space-y-0.5 text-[11px] text-muted">
                  <div><span className="text-up">{tr("starPrompt.beats")}</span> {promptBeats(s)}</div>
                  <div><span className="text-down">{tr("starPrompt.loses")}</span> {promptLoses(s)}</div>
                </div>
                {rivals.length > 0 && (
                  <div className="mt-2 border-t border-line pt-2 font-mono text-[10.5px] tnum text-muted">
                    {tr(mine ? "starPrompt.vsRival" : "starPrompt.vsField") + " "}
                    <span className={plus ? "text-up" : ""}>{"+500 ×" + plus}</span>{" · "}
                    <span className={minus ? "text-down" : ""}>{"−500 ×" + minus}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          {current ? <Button onClick={() => choose(null)}>{tr("starPrompt.clear")}</Button> : <span />}
          <Button onClick={close}>{tr("starPrompt.later")}</Button>
        </div>
      </div>
    </div>
  );
}

export function Overlays() {
  const starFor = useUi((s) => s.starFor);
  const picker = useUi((s) => s.picker);
  const detailId = useUi((s) => s.detail?.id);
  return (
    <>
      {detailId !== undefined && <Detail key={detailId} id={detailId} />}
      {picker && <Picker />}
      {starFor && <StarPrompt key={starFor} uid={starFor} />}
      <Toast />
    </>
  );
}
