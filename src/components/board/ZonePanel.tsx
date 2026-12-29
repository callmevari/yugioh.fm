"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { getCard, isMonster } from "@/lib/cards";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { chosenStar, fieldStats, getTerrain, isStar, terrainByCard } from "@/lib/rules";
import { FREE_LIMIT, GAME_LIMIT, ZONE_LABEL, useBoard, useUi } from "@/lib/store";
import type { BoardCard, BoardZone, HiddenCard, OwnZone } from "@/lib/types";
import { CardFace } from "../CardFace";
import { starEdges, starRisks } from "@/lib/analysis";
import { Delta, StarBadge, StarEdgeBadge } from "../rules-ui";
import { Button } from "../ui";

const DRAG_TYPE = "application/x-fm-card";

const META = {
  hand: { dot: "bg-hand", text: "text-hand", ring: "ring-hand/40", glow: "border-hand/60 bg-hand/[0.06]" },
  field: { dot: "bg-field", text: "text-field", ring: "ring-field/40", glow: "border-field/60 bg-field/[0.06]" },
  enemy: { dot: "bg-enemy", text: "text-enemy", ring: "ring-enemy/40", glow: "border-enemy/60 bg-enemy/[0.06]" },
  magic: { dot: "bg-magic", text: "text-magic", ring: "ring-magic/40", glow: "border-magic/60 bg-magic/[0.06]" },
} as const;

/**
 * Where a card was on screen just before it changed zone. The tile that mounts in the new zone
 * reads it and glides from there (FLIP), so the move reads as one card travelling.
 */
const departures = new Map<string, DOMRect>();
const CLICK_DELAY = 220;

function IconBtn({ title, onClick, children, act }: { title: string; onClick: () => void; children: React.ReactNode; act: string }) {
  return (
    <button
      data-act={act}
      tabIndex={-1}
      title={title}
      aria-label={title}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="grid h-6 w-6 place-items-center rounded-md bg-black/70 text-fg/80 backdrop-blur transition-colors hover:bg-white hover:text-bg [@media(hover:none)]:h-7 [@media(hover:none)]:w-7"
    >
      {children}
    </button>
  );
}

function Tile({ item, zone }: { item: BoardCard; zone: BoardZone }) {
  const card = getCard(item.cardId);
  const { add, remove, move } = useBoard.getState();
  const terrain = useBoard((s) => s.terrain);
  const notify = useUi((s) => s.notify);
  const openDetail = useUi((s) => s.openDetail);
  const lit = useUi((s) => s.highlight.includes(item.uid));
  const dimmed = useUi((s) => s.highlight.length > 0 && !s.highlight.includes(item.uid));
  const other: OwnZone = zone !== "hand" ? "hand" : isMonster(card) ? "field" : "magic";
  const onField = zone === "field" || zone === "enemy";
  const warn = (err: string | null) => err && notify(err, "warn");
  const stats = fieldStats(card, terrain, item.equipBonus);
  const delta = stats.delta;
  const star = chosenStar(item);
  const enemy = useBoard((s) => s.enemy);
  const hidden = useBoard((s) => s.hidden);
  // Hand: either star may still be chosen. Field: only the chosen one counts (both while undecided).
  const rivals = (zone === "hand" || zone === "field") && enemy.length + hidden.length > 0;
  const edges = rivals ? starEdges(card.id, enemy, hidden, zone === "field" ? star : null) : [];
  const risks = rivals ? starRisks(card.id, enemy, hidden, zone === "field" ? star : null) : [];
  const fieldCard = zone === "hand" || zone === "magic" ? terrainByCard(card.id) : undefined;
  const el = useRef<HTMLDivElement>(null);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(() => {
    const from = departures.get(item.uid);
    const node = el.current;
    if (!from || !node) return;
    departures.delete(item.uid);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = node.getBoundingClientRect();
    node.animate(
      [
        { transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(1.06)", zIndex: 30, boxShadow: "0 18px 40px -10px rgb(0 0 0 / 0.7)" },
        { transform: "translate(0,0) scale(1)", zIndex: 30, boxShadow: "0 0 0 0 rgb(0 0 0 / 0)" },
      ],
      { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }, [item.uid]);
  useLayoutEffect(() => () => { if (clickTimer.current) clearTimeout(clickTimer.current); }, []);

  const send = () => {
    if (el.current) departures.set(item.uid, el.current.getBoundingClientRect());
    const err = move(item.uid, other);
    if (err) { departures.delete(item.uid); notify(err, "warn"); }
  };
  // In the hand a double click plays the card, so the single click waits a moment before opening the sheet.
  const onClick = () => {
    if (zone !== "hand") return openDetail(card.id);
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => { clickTimer.current = null; openDetail(card.id); }, CLICK_DELAY);
  };
  const onDoubleClick = () => {
    if (zone !== "hand") return;
    if (clickTimer.current) { clearTimeout(clickTimer.current); clickTimer.current = null; }
    send();
  };
  return (
    <div
      ref={el}
      data-uid={item.uid}
      data-card={card.id}
      data-nav
      tabIndex={0}
      aria-label={card.name}
      onDoubleClick={onDoubleClick}
      title={zone === "hand" ? tr("zones.playTitle", { zone: ZONE_LABEL[other] }) : undefined}
      draggable={zone !== "enemy"}
      onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, item.uid); e.dataTransfer.effectAllowed = "move"; }}
      onClick={onClick}
      className={cx(
        "group relative animate-pop select-none scroll-mt-20 rounded-xl ring-1 transition-all duration-200",
        zone !== "enemy" ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        lit ? "z-10 -translate-y-1 ring-2 ring-gold shadow-[0_8px_30px_-6px_rgb(240_200_105/0.45)]" : edges.length ? "ring-2 ring-up/70 shadow-[0_0_22px_-6px_rgb(155_226_122/0.55)]" : META[zone].ring,
        dimmed && "opacity-35",
        !lit && "hover:-translate-y-0.5",
      )}
    >
      <CardFace card={card} stats={stats} />
      {delta !== 0 && (
        <span className={cx("absolute left-1.5 rounded bg-black/70 px-1 py-0.5 backdrop-blur", onField ? "top-9" : "top-6")} title={tr("zones.terrainDelta", { sign: delta > 0 ? "+" : "−" })}>
          <Delta value={delta} />
        </span>
      )}
      {fieldCard && (
        <button
          data-use-terrain
          onClick={(e) => {
            e.stopPropagation();
            if (clickTimer.current) { clearTimeout(clickTimer.current); clickTimer.current = null; }
            const name = useBoard.getState().useTerrainCard(item.uid);
            if (name) notify(tr("zones.terrainUsed", { name }));
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          title={tr("zones.useTerrainTitle", { name: fieldCard.name })}
          style={{ "--t": fieldCard.color } as React.CSSProperties}
          className="absolute inset-x-1.5 bottom-10 grid h-7 place-items-center rounded-md border border-[color-mix(in_oklab,var(--t)_60%,transparent)] bg-black/80 text-[11px] font-semibold text-[color:var(--t)] backdrop-blur transition-all duration-150 hover:bg-[color:var(--t)] hover:text-bg active:scale-95"
        >
          {tr("zones.useTerrain")}
        </button>
      )}
      {(edges.length > 0 || risks.length > 0) && (
        <div className="absolute inset-x-1.5 bottom-10 flex flex-wrap items-end justify-between gap-1">
          <StarEdgeBadge edges={edges} />
          <StarEdgeBadge edges={risks} risk className="ml-auto" />
        </div>
      )}
      {onField && (
        <button
          data-star-chip
          onClick={(e) => { e.stopPropagation(); useUi.setState({ starFor: item.uid }); }}
          title={star ? tr("zones.star.title", { star }) : tr("zones.star.pick")}
          aria-label={star ? tr("zones.star.aria", { star }) : tr("zones.star.pick")}
          className={cx(
            "absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-md px-1 backdrop-blur transition-colors",
            star ? "bg-black/75 hover:bg-black" : "animate-pulse bg-gold/90 text-[11px] font-bold text-bg hover:bg-gold",
          )}
        >
          {star ? <StarBadge star={star} size="sm" name={false} /> : "?"}
        </button>
      )}
      <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
        {zone !== "enemy" && (
          <IconBtn act="move" title={tr("zones.moveTo", { zone: ZONE_LABEL[other] })} onClick={send}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M2 4h8M7.5 1.5 10 4 7.5 6.5M10 8H2m2.5-2.5L2 8l2.5 2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </IconBtn>
        )}
        <IconBtn act="duplicate" title={tr("zones.duplicate")} onClick={() => warn(add(zone, card.id))}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
        </IconBtn>
        <IconBtn act="remove" title={tr("zones.remove")} onClick={() => remove(item.uid)}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden><path d="m3 3 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
        </IconBtn>
      </div>
    </div>
  );
}

/** A face-down enemy card: our own card back, with the star it shows and the option to reveal it. */
function HiddenTile({ item }: { item: HiddenCard }) {
  const { remove, reveal } = useBoard.getState();
  const openPicker = useUi((s) => s.openPicker);
  const lit = useUi((s) => s.highlight.includes(item.uid));
  const dimmed = useUi((s) => s.highlight.length > 0 && !s.highlight.includes(item.uid));
  const star = item.star && isStar(item.star) ? item.star : null;
  const ask = () => useUi.setState({ starFor: item.uid });
  return (
    <div
      data-uid={item.uid}
      data-hidden-card
      data-nav
      tabIndex={0}
      aria-label={tr("zones.hidden.name")}
      onClick={ask}
      title={tr("zones.hidden.title")}
      className={cx(
        "group relative animate-pop cursor-pointer select-none rounded-xl ring-1 transition-all duration-200",
        lit ? "z-10 -translate-y-1 ring-2 ring-gold" : "ring-enemy/40 hover:-translate-y-0.5",
        dimmed && "opacity-35",
      )}
    >
      <div className="relative grid aspect-[5/7] w-full place-items-center overflow-hidden rounded-xl border border-enemy/30 bg-[repeating-linear-gradient(135deg,#191217_0_7px,#22161d_7px_14px)]">
        <div className="absolute inset-2 rounded-lg border border-enemy/25" />
        <div className="grid h-12 w-12 place-items-center rounded-full border border-enemy/40 bg-black/50 text-xl font-semibold text-enemy/80">?</div>
        <CardBack />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent px-2 pb-1.5 pt-5">
          <div className="truncate text-[11px] font-medium leading-tight text-fg/90">{tr("zones.hidden.name")}</div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-enemy/80">{tr("zones.hidden.unknown")}</div>
        </div>
      </div>
      <button
        data-star-chip
        onClick={(e) => { e.stopPropagation(); ask(); }}
        aria-label={star ? tr("zones.star.aria", { star }) : tr("zones.star.pick")}
        className={cx("absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-md px-1 backdrop-blur transition-colors", star ? "bg-black/75 hover:bg-black" : "animate-pulse bg-gold/90 text-[11px] font-bold text-bg hover:bg-gold")}
      >
        {star ? <StarBadge star={star} size="sm" name={false} /> : "?"}
      </button>
      <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
        <IconBtn
          act="reveal"
          title={tr("zones.hidden.revealTitle")}
          onClick={() => openPicker({ title: tr("zones.hidden.revealPicker"), hint: tr("zones.hint.monsters"), monstersOnly: true, onPick: (id) => reveal(item.uid, id) })}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M1 6s1.8-3.2 5-3.2S11 6 11 6 9.2 9.2 6 9.2 1 6 1 6Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="6" cy="6" r="1.4" fill="currentColor" /></svg>
        </IconBtn>
        <IconBtn act="remove" title={tr("zones.remove")} onClick={() => remove(item.uid)}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden><path d="m3 3 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
        </IconBtn>
      </div>
    </div>
  );
}

const NO_HIDDEN: HiddenCard[] = [];
/** Same switch as the card pictures: with it on, public/cards/back.<ext> replaces the built-in card back. */
const BACK_EXT = process.env.NEXT_PUBLIC_CARD_IMAGES;

/** The back file may be in a different format than the card pictures: try each in turn. */
const BACK_EXTS = [...new Set([BACK_EXT, "webp", "jpg", "png"].filter((e): e is string => !!e))];

function CardBack() {
  const [i, setI] = useState(0);
  if (!BACK_EXT || i >= BACK_EXTS.length) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img data-own-back src={"/cards/back." + BACK_EXTS[i]} alt="" draggable={false} onError={() => setI((n) => n + 1)} className="absolute inset-0 h-full w-full object-cover" />;
}

export function ZonePanel({ zone }: { zone: BoardZone }) {
  const items = useBoard((s) => s[zone]);
  const hidden = useBoard((s) => (zone === "enemy" ? s.hidden : NO_HIDDEN));
  const used = items.length + hidden.length;
  const gameLimits = useBoard((s) => s.gameLimits);
  // The terrain covers both monster rows: they take its color while it is active.
  const tint = useBoard((s) => (zone === "field" || zone === "enemy" ? getTerrain(s.terrain)?.color : undefined));
  const { add, move, clear } = useBoard.getState();
  const openPicker = useUi((s) => s.openPicker);
  const notify = useUi((s) => s.notify);
  const [over, setOver] = useState(false);
  const meta = META[zone];
  const label = ZONE_LABEL[zone];
  const limit = gameLimits ? GAME_LIMIT : FREE_LIMIT;
  const full = used >= limit;
  // The enemy field is optional: it stays a slim bar until the first card is added.
  const collapsed = zone === "enemy" && used === 0;
  const placeholders = collapsed ? 0 : gameLimits ? GAME_LIMIT - used : full ? 0 : 1;
  const droppable = zone !== "enemy";

  const pick = () =>
    openPicker({
      title: tr("zones.addTo", { zone: label }),
      hint: zone === "hand" ? tr("zones.hint.hand") : zone === "magic" ? tr("zones.hint.magic") : tr("zones.hint.monsters"),
      monstersOnly: zone === "field" || zone === "enemy",
      supportOnly: zone === "magic",
      keepOpen: true,
      onPick: (id) => add(zone, id),
    });

  return (
    <section
      data-zone={zone}
      onDragOver={(e) => { if (droppable && e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => {
        setOver(false);
        if (!droppable) return;
        const uid = e.dataTransfer.getData(DRAG_TYPE);
        if (!uid || items.some((c) => c.uid === uid)) return;
        e.preventDefault();
        const err = move(uid, zone as OwnZone);
        if (err) notify(err, "warn");
      }}
      style={tint && !over && !collapsed ? ({ "--t": tint, borderColor: "color-mix(in oklab, var(--t) 38%, transparent)", backgroundImage: "linear-gradient(180deg, color-mix(in oklab, var(--t) 11%, transparent), color-mix(in oklab, var(--t) 3%, transparent))" } as React.CSSProperties) : undefined}
      className={cx("rounded-2xl border p-4 transition-colors duration-500", over ? meta.glow : "border-line bg-panel/60", collapsed && "border-dashed bg-transparent py-3")}
    >
      <header className={cx("flex flex-wrap items-center gap-x-3 gap-y-2", !collapsed && "mb-3")}>
        <span className={cx("h-2 w-2 rounded-full", meta.dot)} />
        <h2 className={cx("text-[13px] font-semibold tracking-[0.14em]", meta.text)}>{label}</h2>
        <span className="hidden text-xs text-muted sm:inline">{tr("zones.sub." + zone)}</span>
        {!collapsed && <span className="font-mono text-xs tnum text-faint">{used + "/" + limit}</span>}
        <div className="ml-auto flex gap-1">
          {!collapsed && <Button onClick={() => clear(zone)} disabled={!used}>{tr("zones.clear")}</Button>}
          {zone === "enemy" && (
            <Button
              kb="add-hidden"
              variant="outline"
              disabled={full}
              title={tr("zones.hidden.addTitle")}
              onClick={() => { const err = useBoard.getState().addHidden(); if (err) notify(err, "warn"); }}
            >
              {tr("zones.hidden.add")}
            </Button>
          )}
          <Button kb={"add-" + zone} variant="outline" onClick={pick} disabled={full}>{tr("zones.add")}</Button>
        </div>
      </header>
      {collapsed ? (
        <p className="mt-1 text-xs text-faint sm:hidden">{tr("zones.sub.enemy")}</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))]">
          {items.map((it) => <Tile key={it.uid} item={it} zone={zone} />)}
          {hidden.map((it) => <HiddenTile key={it.uid} item={it} />)}
          {Array.from({ length: placeholders }, (_, i) => (
            <button
              key={"empty-" + i}
              onClick={pick}
              aria-label={tr("zones.addCardAria", { zone: label })}
              className="grid aspect-[5/7] place-items-center rounded-xl border border-dashed border-line text-faint transition-all duration-150 hover:border-line-strong hover:bg-white/[0.03] hover:text-fg"
            >
              <svg width="18" height="18" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
