"use client";

import { getCard, isMonster } from "@/lib/cards";
import type { Combo } from "@/lib/engine";
import { captureMaterials, playFusion } from "@/lib/fuse-fx";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { terrainDelta } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import { CardFace } from "../CardFace";
import { starEdges, starRisks } from "@/lib/analysis";
import { Delta, StarEdgeBadge } from "../rules-ui";
import { ZoneChip } from "../ui";
import { ComboEquips } from "./EquipRows";

const KIND_LABEL = { hand: "Hand", mixed: "Field + Hand" } as const;

export function ComboRow({ combo, rank }: { combo: Combo; rank?: number }) {
  const setHighlight = useUi((s) => s.setHighlight);
  const openDetail = useUi((s) => s.openDetail);
  const notify = useUi((s) => s.notify);
  const fuseNow = (equipUid?: string) => {
    const uids = combo.materials.map((m) => m.uid);
    setHighlight([]);
    const before = new Set([...useBoard.getState().field, ...useBoard.getState().hand].map((c) => c.uid));
    const ghosts = captureMaterials(equipUid ? [...uids, equipUid] : uids);
    const err = useBoard.getState().play(uids, combo.result, equipUid);
    if (!err) {
      const s = useBoard.getState();
      const made = [...s.field, ...s.hand].find((c) => !before.has(c.uid));
      if (made) playFusion(ghosts, made.uid);
    }
    notify(err ?? getCard(combo.result).name + (isMonster(getCard(combo.result)) ? " → FIELD" : " → HAND"), err ? "warn" : "ok");
  };
  const result = getCard(combo.result);
  const delta = useBoard((s) => terrainDelta(s.terrain, getCard(combo.result)));
  const chain = combo.steps.length > 1;
  const enemy = useBoard((s) => s.enemy);
  const hidden = useBoard((s) => s.hidden);
  const edges = enemy.length + hidden.length ? starEdges(combo.result, enemy, hidden) : [];
  const risks = enemy.length + hidden.length ? starRisks(combo.result, enemy, hidden) : [];
  return (
    <li
      data-combo
      data-nav
      data-combo-rank={rank}
      tabIndex={0}
      aria-label={combo.materials.map((m) => getCard(m.cardId).name).join(" + ") + " = " + getCard(combo.result).name}
      onMouseEnter={() => setHighlight(combo.materials.map((m) => m.uid))}
      onMouseLeave={() => setHighlight([])}
      onFocus={() => setHighlight(combo.materials.map((m) => m.uid))}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHighlight([]); }}
      className={cx(
        "group animate-rise scroll-mt-4 rounded-xl border bg-panel p-3 transition-colors duration-150 hover:bg-raised",
        edges.length ? "border-up/40 hover:border-up/70" : "border-line hover:border-line-strong",
      )}
    >
      <div className="mb-2.5 flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-faint">
        {rank !== undefined && <span className="font-mono tnum text-muted">{String(rank).padStart(2, "0")}</span>}
        <span>{KIND_LABEL[combo.kind]}</span>
        {chain && <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-muted">{tr("fusions.chain", { count: combo.materials.length })}</span>}
        <button
          data-fuse
          onClick={() => fuseNow()}
          title={tr("fusions.fuseTitle")}
          className="ml-auto inline-flex min-h-7 items-center gap-1 rounded-md bg-gold/15 px-2.5 text-[11px] font-semibold normal-case tracking-normal text-gold transition-all duration-150 hover:bg-gold hover:text-bg active:scale-95"
        >
          {tr("fusions.fuse")}
          {rank !== undefined && rank <= 9 && <kbd className="rounded border border-current/30 px-1 font-mono text-[9px] leading-[14px] opacity-70 [@media(hover:none)]:hidden">{rank}</kbd>}
        </button>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-1.5 overflow-x-auto pb-1">
          {combo.materials.map((m, i) => (
            <div key={m.uid} className="flex shrink-0 items-center gap-1.5">
              {i > 0 && <span className="text-sm text-faint">+</span>}
              <button onClick={() => openDetail(m.cardId)} className="w-[58px] text-left transition-transform duration-150 hover:-translate-y-0.5 sm:w-[64px]">
                <ZoneChip zone={m.zone} className="mb-1" />
                <CardFace
                  card={getCard(m.cardId)}
                  size="sm"
                  className={m.zone === "hand" ? "ring-1 ring-hand/50" : "ring-1 ring-field/50"}
                />
              </button>
            </div>
          ))}
        </div>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" className="shrink-0 text-faint transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-gold" aria-hidden>
          <path d="M2.5 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <button onClick={() => openDetail(result.id)} className="flex w-[136px] shrink-0 flex-col text-left sm:w-[156px]">
          <span className="mb-1 inline-flex h-4 w-fit items-center rounded bg-gold/15 px-1 text-[9px] font-bold uppercase tracking-wider text-gold">{tr("fusions.result")}</span>
          <span className="flex items-center gap-2">
            <span className="w-[58px] shrink-0 sm:w-[66px]"><CardFace card={result} size="sm" className="ring-1 ring-gold/50" /></span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-[12px] font-medium leading-tight">{result.name}</span>
              {isMonster(result) ? (
                <span className="mt-1 block font-mono text-[11px] leading-snug tnum">
                  <span className="block"><span className="text-faint">ATK </span><span className="font-semibold text-gold">{result.atk}</span></span>
                  <span className="block"><span className="text-faint">DEF </span><span className="font-semibold text-fg/85">{result.def}</span></span>
                  {delta !== 0 && <span className="block" title={tr("fusions.terrainTitle")}><Delta value={delta} /></span>}
                  {(edges.length > 0 || risks.length > 0) && (
                    <span className="mt-1 flex flex-wrap gap-1"><StarEdgeBadge edges={edges} compact /><StarEdgeBadge edges={risks} risk compact /></span>
                  )}
                </span>
              ) : (
                <span className="mt-1 block text-[11px] text-muted">{result.type}</span>
              )}
            </span>
          </span>
        </button>
      </div>
      {chain && (
        <p className="mt-2 truncate border-t border-line pt-2 text-[11px] text-muted">
          <span className="text-faint">{tr("fusions.steps")} </span>
          {combo.steps.map((s) => getCard(s).name).join("  →  ")}
        </p>
      )}
      <ComboEquips resultId={combo.result} materialUids={combo.materials.map((m) => m.uid)} onApply={fuseNow} />
    </li>
  );
}
