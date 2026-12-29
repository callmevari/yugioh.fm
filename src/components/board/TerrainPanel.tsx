"use client";

import { useMemo } from "react";
import { terrainReport, type SideReport, type Tone } from "@/lib/analysis";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { TERRAINS, fieldStats, getTerrain } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import type { Card } from "@/lib/types";
import { Delta, Hint, TerrainIcon } from "../rules-ui";
import { ZoneChip } from "../ui";

const TONE: Record<Tone, string> = {
  good: "bg-up/15 text-up",
  bad: "bg-down/15 text-down",
  mixed: "bg-gold/15 text-gold",
  neutral: "bg-white/[0.06] text-muted",
};

function Count({ r }: { r: SideReport }) {
  if (!r.total) return <span className="text-faint">—</span>;
  if (!r.up.length && !r.down.length) return <span className="text-faint">0</span>;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tnum">
      {r.up.length > 0 && <span className="text-up">{"▲" + r.up.length}</span>}
      {r.down.length > 0 && <span className="text-down">{"▼" + r.down.length}</span>}
    </span>
  );
}

function Affected({ title, zone, cards, terrainId, total }: { title: string; zone: "hand" | "field" | "enemy"; cards: Card[]; terrainId: number; total: number }) {
  const openDetail = useUi((s) => s.openDetail);
  return (
    <div className="min-w-0">
      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted">
        <ZoneChip zone={zone} /> {title}
      </p>
      {cards.length === 0 ? (
        <p className="text-[11px] text-faint">{total ? tr("terrainPanel.noChange") : tr("terrainPanel.noMonsters")}</p>
      ) : (
        <ul className="space-y-1">
          {cards.map((c, i) => {
            const s = fieldStats(c, terrainId);
            return (
              <li key={c.id + "-" + i}>
                <button onClick={() => openDetail(c.id)} className="flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-left text-xs transition-colors hover:bg-white/[0.05]">
                  <Delta value={s.delta} />
                  <span className="min-w-0 flex-1 truncate text-fg/90">{c.name}</span>
                  <span className="shrink-0 font-mono text-[10.5px] tnum text-muted">
                    {c.atk + "→"}<span className={s.delta > 0 ? "text-up" : "text-down"}>{s.atk}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Active-terrain selector plus an at-a-glance verdict for each of the six field cards. */
export function TerrainPanel() {
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const enemy = useBoard((s) => s.enemy);
  const active = useBoard((s) => s.terrain);
  const set = useBoard((s) => s.set);
  const reports = useMemo(() => TERRAINS.map((t) => terrainReport(t, hand, field, enemy)), [hand, field, enemy]);
  const inHand = useMemo(() => new Set(hand.map((c) => c.cardId)), [hand]);
  const current = active ? reports[active - 1] : null;
  const terrain = getTerrain(active);

  return (
    <section className="rounded-2xl border border-line bg-panel/60 p-4">
      <header className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <TerrainIcon id={active} className="text-muted" />
        <h2 className="text-[13px] font-semibold tracking-[0.14em] text-fg/90">{tr("terrainPanel.title")}</h2>
        <span className="text-xs text-muted">
          {terrain ? tr("terrainPanel.active", { name: terrain.name, desc: terrain.es }) : tr("terrainPanel.normal")}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {active !== 0 && (
            <button onClick={() => set({ terrain: 0 })} className="rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-white/[0.06] hover:text-fg">
              {tr("terrainPanel.reset")}
            </button>
          )}
          <Hint href="/mechanics/terrain" text={tr("terrainPanel.hint")} />
        </span>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {reports.map((r) => {
          const on = active === r.terrain.id;
          return (
            <button
              key={r.terrain.id}
              aria-pressed={on}
              onClick={() => set({ terrain: on ? 0 : r.terrain.id })}
              title={"+500: " + r.terrain.up.join(", ") + (r.terrain.down.length ? " · −500: " + r.terrain.down.join(", ") : "")}
              style={{ "--t": r.terrain.color } as React.CSSProperties}
              className={cx(
                "flex min-h-[92px] flex-col rounded-xl border p-2.5 text-left transition-all duration-150 active:scale-[0.98]",
                on ? "border-[color:var(--t)] bg-[color-mix(in_oklab,var(--t)_12%,transparent)]" : "border-line hover:border-line-strong hover:bg-white/[0.03]",
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: r.terrain.color }}>
                <TerrainIcon id={r.terrain.id} />
                {r.terrain.name}
                {inHand.has(r.terrain.cardId) && <span className="ml-auto rounded bg-hand/20 px-1 text-[9px] font-bold uppercase tracking-wider text-hand" title={tr("terrainPanel.inHandTitle")}>Hand</span>}
              </span>
              <span className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-0.5 text-[10.5px] text-muted">
                <span>{tr("terrainPanel.you")}</span>
                <span className="flex gap-1.5"><Count r={{ up: [...r.field.up, ...r.hand.up], down: [...r.field.down, ...r.hand.down], total: r.field.total + r.hand.total }} /></span>
                <span>{tr("terrainPanel.rival")}</span>
                <span><Count r={r.enemy} /></span>
              </span>
              <span className={cx("mt-auto w-fit rounded px-1.5 py-0.5 text-[10px] font-semibold", TONE[r.verdict.tone])}>{r.verdict.label}</span>
            </button>
          );
        })}
      </div>

      {current && (
        <div key={current.terrain.id} className="mt-4 animate-rise border-t border-line pt-4">
          <p className="mb-3 text-xs leading-relaxed text-muted">
            <span className="font-medium" style={{ color: current.terrain.color }}>{current.terrain.name}</span>
            {" " + tr("terrainPanel.raises") + " "}<span className="text-fg/90">{current.terrain.up.join(", ")}</span>
            {current.terrain.down.length > 0 && <>{" " + tr("terrainPanel.lowers") + " "}<span className="text-fg/90">{current.terrain.down.join(", ")}</span></>}
            {". " + tr("terrainPanel.bothFields")}
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Affected title={tr("terrainPanel.affected.field")} zone="field" cards={[...current.field.up, ...current.field.down]} terrainId={current.terrain.id} total={current.field.total} />
            <Affected title={tr("terrainPanel.affected.hand")} zone="hand" cards={[...current.hand.up, ...current.hand.down]} terrainId={current.terrain.id} total={current.hand.total} />
            <Affected title={tr("terrainPanel.affected.enemy")} zone="enemy" cards={[...current.enemy.up, ...current.enemy.down]} terrainId={current.terrain.id} total={current.enemy.total} />
          </div>
        </div>
      )}
    </section>
  );
}
