"use client";

import { useEffect, useMemo, useState } from "react";
import { CARDS, getCard, isMonster } from "@/lib/cards";
import { bestPerResult, findCombos, sortCombos, type Combo } from "@/lib/engine";
import { fuse, recipesFor } from "@/lib/fusions";
import { tr } from "@/i18n";
import { useHydrated } from "@/lib/hooks";
import { fieldStats, getTerrain } from "@/lib/rules";
import { GAME_LIMIT, useBoard, useUi, type BoardPanel } from "@/lib/store";
import type { Zone } from "@/lib/types";
import { CardLine } from "../CardFace";
import { Button, Empty, Segmented, Toggle, ZoneChip } from "../ui";
import { BattlePanel } from "./BattlePanel";
import { ComboRow } from "./ComboRow";
import { DirectEquips } from "./EquipRows";
import { SupportPanel } from "./SupportPanel";
import { TerrainPanel } from "./TerrainPanel";
import { ZonePanel } from "./ZonePanel";

const MONSTER_IDS = CARDS.filter(isMonster).map((c) => c.id);

function randomHand(): number[] {
  for (let tries = 0; tries < 200; tries++) {
    const ids = Array.from({ length: GAME_LIMIT }, () => MONSTER_IDS[Math.floor(Math.random() * MONSTER_IDS.length)]);
    if (ids.some((a, i) => ids.some((b, j) => i < j && fuse(a, b) !== undefined))) return ids;
  }
  return [];
}

function TargetPanel({ targetId, combos }: { targetId: number; combos: Combo[] }) {
  const target = getCard(targetId);
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const { add, set } = useBoard.getState();
  const notify = useUi((s) => s.notify);
  const openDetail = useUi((s) => s.openDetail);
  const hits = useMemo(() => combos.filter((c) => c.result === targetId).sort((a, b) => a.materials.length - b.materials.length), [combos, targetId]);

  const near = useMemo(() => {
    const owned = new Map<number, Zone>();
    for (const c of field) owned.set(c.cardId, "field");
    for (const c of hand) owned.set(c.cardId, "hand");
    const out: { have: number; zone: Zone; need: number }[] = [];
    for (const [a, b] of recipesFor(targetId)) {
      if (owned.has(a) && !owned.has(b)) out.push({ have: a, zone: owned.get(a)!, need: b });
      else if (owned.has(b) && !owned.has(a)) out.push({ have: b, zone: owned.get(b)!, need: a });
    }
    return out.sort((x, y) => getCard(x.need).atk - getCard(y.need).atk);
  }, [hand, field, targetId]);

  const total = recipesFor(targetId).length;

  return (
    <div className="animate-rise rounded-xl border border-gold/25 bg-gold/[0.04] p-3">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gold">{tr("board.target.label")}</span>
        <button onClick={() => openDetail(targetId)} className="flex min-w-0 flex-1 rounded-lg px-1 py-0.5 transition-colors hover:bg-white/[0.05]">
          <CardLine card={target} />
        </button>
        <Button onClick={() => set({ targetId: null })} title={tr("board.target.removeTitle")}>{tr("board.target.remove")}</Button>
      </div>
      <p className="mt-2 text-xs text-muted">
        {total === 0
          ? tr("board.target.notFusable")
          : hits.length > 0
            ? tr(hits.length === 1 ? "board.target.hitsOne" : "board.target.hitsMany", { count: hits.length, total })
            : tr("board.target.none", { total })}
      </p>
      {hits.length > 0 && <ul className="mt-2.5 space-y-2">{hits.slice(0, 6).map((c) => <ComboRow key={c.key} combo={c} />)}</ul>}
      {hits.length === 0 && near.length > 0 && (
        <div className="mt-2.5">
          <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-faint">{tr("board.target.missingOne")}</p>
          <ul className="space-y-0.5">
            {near.slice(0, 6).map((n) => (
              <li key={n.have + "-" + n.need} className="flex items-center gap-2 rounded-lg px-1 py-1 text-xs">
                <ZoneChip zone={n.zone} />
                <span className="min-w-0 flex-1 truncate text-fg/85">{getCard(n.have).name}</span>
                <span className="text-faint">+</span>
                <button onClick={() => openDetail(n.need)} className="min-w-0 flex-1 truncate text-left text-gold hover:underline">{getCard(n.need).name}</button>
                <Button
                  variant="outline"
                  className="!px-2 !py-0.5"
                  onClick={() => { const err = add("hand", n.need); if (err) notify(err, "warn"); }}
                >
                  + Hand
                </Button>
              </li>
            ))}
          </ul>
          {near.length > 6 && <p className="mt-1 px-1 text-[11px] text-faint">{tr("board.target.more", { count: near.length - 6 })}</p>}
        </div>
      )}
    </div>
  );
}

/** Ambient light in the color of the active terrain, behind the whole board. Fades when the terrain changes. */
function TerrainBackdrop({ terrain }: { terrain: number }) {
  const t = getTerrain(terrain);
  // Keeps the last color while fading out, so going back to the normal field is a fade, not a cut.
  const [color, setColor] = useState(t?.color ?? "transparent");
  if (t && t.color !== color) setColor(t.color);
  return (
    <div
      aria-hidden
      data-terrain-backdrop={t ? t.name : "none"}
      style={{
        opacity: t ? 1 : 0,
        "--t": color,
        backgroundImage:
          "radial-gradient(90% 55% at 50% 0%, color-mix(in oklab, var(--t) 22%, transparent), transparent 70%), radial-gradient(60% 45% at 0% 100%, color-mix(in oklab, var(--t) 13%, transparent), transparent 70%), radial-gradient(60% 45% at 100% 85%, color-mix(in oklab, var(--t) 10%, transparent), transparent 70%)",
      } as React.CSSProperties}
      className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-700 motion-reduce:transition-none"
    />
  );
}

export function Board() {
  const hydrated = useHydrated();
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const gameLimits = useBoard((s) => s.gameLimits);
  const chains = useBoard((s) => s.chains);
  const unique = useBoard((s) => s.unique);
  const sort = useBoard((s) => s.sort);
  const source = useBoard((s) => s.source);
  const targetId = useBoard((s) => s.targetId);
  const enemy = useBoard((s) => s.enemy);
  const magic = useBoard((s) => s.magic);
  const hiddenCount = useBoard((s) => s.hidden.length);
  const terrain = useBoard((s) => s.terrain);
  const panel = useBoard((s) => s.panel);
  const canUndo = useBoard((s) => s.undo !== null);
  const { set, clear, add } = useBoard.getState();
  const openPicker = useUi((s) => s.openPicker);
  const [limit, setLimit] = useState(40);

  // Chains are always computed so the target finder can see every reachable card.
  const all = useMemo(() => findCombos(hand, field, { chains: true }), [hand, field]);
  const counts = useMemo(() => {
    const base = chains ? all : all.filter((c) => c.steps.length === 1);
    return { base, all: base.length, hand: base.filter((c) => c.kind === "hand").length, mixed: base.filter((c) => c.kind === "mixed").length };
  }, [all, chains]);
  const visible = useMemo(() => {
    const filtered = source === "all" ? counts.base : counts.base.filter((c) => c.kind === source);
    const sorted = sortCombos(filtered, sort);
    return unique ? bestPerResult(sorted) : sorted;
  }, [counts.base, source, sort, unique]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openPicker({ title: tr("zones.addTo", { zone: "HAND" }), hint: tr("zones.hint.hand"), keepOpen: true, onPick: (id) => useBoard.getState().add("hand", id) });
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [openPicker]);

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_500px]">
        <div className="space-y-4">
          <div className="h-64 animate-pulse rounded-2xl border border-line bg-panel/60" />
          <div className="h-64 animate-pulse rounded-2xl border border-line bg-panel/60" />
        </div>
        <div className="h-96 animate-pulse rounded-2xl border border-line bg-panel/60" />
      </div>
    );
  }

  const boardEmpty = hand.length + field.length + magic.length === 0;
  const best = visible[0] ? getCard(visible[0].result) : null;
  const supportCount = new Set([...hand, ...magic].filter((c) => !isMonster(getCard(c.cardId))).map((c) => c.cardId)).size;
  const tabs: { value: BoardPanel; label: string }[] = [
    { value: "fusions", label: tr("board.tabs.fusions", { count: counts.all }) },
    { value: "support", label: tr("board.tabs.support", { count: supportCount }) },
    { value: "battle", label: enemy.length + hiddenCount ? tr("board.tabs.battleCount", { count: enemy.length + hiddenCount }) : tr("board.tabs.battle") },
  ];
  const activeTerrain = getTerrain(terrain);

  return (
    <div data-board className="isolate grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_500px]">
      <TerrainBackdrop terrain={terrain} />
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{tr("board.title")}</h1>
            <p className="mt-1 text-sm text-muted">
              {tr("board.subtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Toggle
              checked={gameLimits}
              onChange={(v) => set({ gameLimits: v })}
              title={tr("board.limits.title")}
            >
              {tr("board.limits.label")}
            </Toggle>
            <Button
              variant="outline"
              title={tr("board.randomHand.title")}
              onClick={() => { clear("hand"); randomHand().forEach((id) => add("hand", id)); }}
            >
              {tr("board.randomHand.label")}
            </Button>
            <Button onClick={() => clear()} disabled={boardEmpty && enemy.length + hiddenCount === 0}>{tr("board.clearAll")}</Button>
          </div>
        </div>
        <ZonePanel zone="enemy" />
        <ZonePanel zone="field" />
        <ZonePanel zone="magic" />
        <ZonePanel zone="hand" />
        <TerrainPanel />
        <p className="px-1 text-xs leading-relaxed text-faint">
          {tr("board.help.before")} <kbd className="rounded border border-line px-1 font-mono text-[10px]">⌘K</kbd> {tr("board.help.after")} {tr("board.help.keys")}
        </p>
      </div>

      <aside className="min-w-0 space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1">
        <div role="tablist" aria-label={tr("board.tabs.aria")} className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-panel/60 p-1">
          {tabs.map((t) => (
            <button
              key={t.value}
              role="tab"
              aria-selected={panel === t.value}
              onClick={() => set({ panel: t.value })}
              className={"min-h-9 rounded-lg px-2 text-xs font-medium transition-all duration-150 " + (panel === t.value ? "bg-white/[0.1] text-fg shadow-sm" : "text-muted hover:text-fg")}
            >
              {t.label}
            </button>
          ))}
        </div>
        {panel === "support" && <SupportPanel />}
        {panel === "battle" && <BattlePanel />}
        {panel === "fusions" && (<>
        <div className="rounded-2xl border border-line bg-panel/60 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold">
              {tr("fusions.title")} <span className="ml-1 font-mono text-xs font-normal tnum text-muted">{visible.length}</span>
            </h2>
            {best && isMonster(best) && (
              <span className="truncate text-xs text-muted">
                {tr("fusions.best")} <span className="font-mono font-semibold tnum text-gold">{sort === "atk" ? fieldStats(best, terrain).atk + " ATK" : fieldStats(best, terrain).def + " DEF"}</span>
                {activeTerrain && fieldStats(best, terrain).delta !== 0 && <span className="text-faint">{" " + tr("fusions.onTerrain", { terrain: activeTerrain.name })}</span>}
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Segmented
              label={tr("fusions.sort.label")}
              value={sort}
              onChange={(v) => set({ sort: v })}
              options={[{ value: "atk", label: "ATK ↓", title: tr("fusions.sort.atkTitle") }, { value: "def", label: "DEF ↓", title: tr("fusions.sort.defTitle") }]}
            />
            <Segmented
              label={tr("fusions.source.label")}
              value={source}
              onChange={(v) => { set({ source: v }); setLimit(40); }}
              options={[
                { value: "all", label: tr("fusions.source.all", { count: counts.all }) },
                { value: "hand", label: "Hand · " + counts.hand },
                { value: "mixed", label: "Field+Hand · " + counts.mixed },
              ]}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Toggle checked={chains} onChange={(v) => set({ chains: v })} title={tr("fusions.chains.title")}>{tr("fusions.chains.label")}</Toggle>
            <Toggle checked={unique} onChange={(v) => set({ unique: v })} title={tr("fusions.unique.title")}>{tr("fusions.unique.label")}</Toggle>
            <Button
              variant="outline"
              className="ml-auto"
              onClick={() => openPicker({ title: tr("fusions.target.pickTitle"), hint: tr("fusions.target.pickHint"), onPick: (id) => set({ targetId: id }) })}
            >
              {targetId ? tr("fusions.target.change") : tr("fusions.target.find")}
            </Button>
          </div>
        </div>

        {canUndo && (
          <div className="flex animate-rise items-center justify-between gap-3 rounded-xl border border-line bg-panel/60 px-3 py-2 text-xs text-muted">
            <span>{tr("fusions.played")}</span>
            <Button variant="outline" onClick={() => useBoard.getState().undoPlay()}>{tr("fusions.undo")}</Button>
          </div>
        )}
        {targetId !== null && <TargetPanel targetId={targetId} combos={all} />}

        {visible.length === 0 ? (
          <Empty title={boardEmpty ? tr("fusions.empty.boardTitle") : tr("fusions.empty.noneTitle")}>
            {boardEmpty ? tr("fusions.empty.boardBody") : tr("fusions.empty.source." + source)}
          </Empty>
        ) : (
          <ul className="space-y-2">
            {visible.slice(0, limit).map((c, i) => <ComboRow key={c.key} combo={c} rank={i + 1} />)}
          </ul>
        )}
        <DirectEquips />
        {visible.length > limit && (
          <div className="text-center">
            <Button variant="outline" onClick={() => setLimit((l) => l + 80)}>{tr("fusions.showMore", { count: visible.length - limit })}</Button>
          </div>
        )}
        </>)}
      </aside>
    </div>
  );
}
