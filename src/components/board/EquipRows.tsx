"use client";

import { equipped, equipsFor, type EquipOption } from "@/lib/analysis";
import { tr } from "@/i18n";
import { getCard, isMonster } from "@/lib/cards";
import { useBoard, useUi } from "@/lib/store";
import { CardFace } from "../CardFace";
import { Button, ZoneChip } from "../ui";

function Stats({ monsterId, bonus, currentBonus }: { monsterId: number; bonus: number; currentBonus: number }) {
  const terrain = useBoard((s) => s.terrain);
  const e = equipped(monsterId, bonus, terrain, currentBonus);
  return (
    <span className="shrink-0 text-right font-mono text-[10.5px] leading-snug tnum">
      <span className="block"><span className="text-faint">ATK </span><span className="text-muted">{e.from.atk + "→"}</span><span className="font-semibold text-up">{e.atk}</span></span>
      <span className="block"><span className="text-faint">DEF </span><span className="text-muted">{e.from.def + "→"}</span><span className="font-semibold text-up">{e.def}</span></span>
    </span>
  );
}

function EquipLine({ monsterId, option, extraUids, currentBonus = 0, actionLabel, onApply }: {
  monsterId: number;
  option: EquipOption;
  extraUids: string[];
  currentBonus?: number;
  actionLabel: string;
  onApply: (uid: string) => void;
}) {
  const openDetail = useUi((s) => s.openDetail);
  const setHighlight = useUi((s) => s.setHighlight);
  const card = getCard(option.cardId);
  return (
    <li
      data-equip-line
      onMouseEnter={(e) => { e.stopPropagation(); setHighlight([option.uid, ...extraUids]); }}
      className="flex items-center gap-2"
    >
      <span className="text-sm font-medium text-up" aria-hidden>+</span>
      <button onClick={() => openDetail(card.id)} className="w-[34px] shrink-0 transition-transform duration-150 hover:-translate-y-0.5" title={card.name}>
        <CardFace card={card} size="sm" className="ring-1 ring-up/50" />
      </button>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-xs font-medium text-fg/90">{card.name}</span>
          {option.count > 1 && <span className="font-mono text-[10px] tnum text-muted">{"×" + option.count}</span>}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5">
          <ZoneChip zone={option.zone} />
          <span className="font-mono text-[10px] font-semibold tnum text-up">{"+" + option.bonus}</span>
        </span>
      </span>
      <Stats monsterId={monsterId} bonus={option.bonus} currentBonus={currentBonus} />
      <Button variant="outline" className="max-w-24 shrink-0" onClick={() => onApply(option.uid)}>{actionLabel}</Button>
    </li>
  );
}

/** Under a fusion: the equips I hold that its result can take. */
export function ComboEquips({ resultId, materialUids, onApply }: { resultId: number; materialUids: string[]; onApply: (uid: string) => void }) {
  const hand = useBoard((s) => s.hand);
  const magic = useBoard((s) => s.magic);
  if (!isMonster(getCard(resultId))) return null;
  const options = equipsFor(resultId, hand, magic, materialUids);
  if (!options.length) return null;
  return (
    <div className="mt-2 border-t border-line pt-2">
      <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-faint">{tr(options.length > 1 ? "equips.afterMany" : "equips.after")}</p>
      <ul className="space-y-1.5">
        {options.map((o) => <EquipLine key={o.cardId} monsterId={resultId} option={o} extraUids={materialUids} actionLabel={tr("equips.fuseAndEquip")} onApply={onApply} />)}
      </ul>
    </div>
  );
}

/** Equips I hold that fit the monsters already on my FIELD or in my HAND, no fusion needed. */
export function DirectEquips() {
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const magic = useBoard((s) => s.magic);
  const openDetail = useUi((s) => s.openDetail);
  const setHighlight = useUi((s) => s.setHighlight);
  const notify = useUi((s) => s.notify);
  const rows = [...field.map((c) => ({ c, zone: "field" as const })), ...hand.map((c) => ({ c, zone: "hand" as const }))]
    .filter(({ c }) => isMonster(getCard(c.cardId)))
    .map((r) => ({ ...r, options: equipsFor(r.c.cardId, hand, magic) }))
    .filter((r) => r.options.length);
  if (!rows.length) return null;
  return (
    <section data-direct-equips className="animate-rise rounded-xl border border-up/25 bg-panel p-3">
      <h3 className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-faint">
        <span className="rounded bg-up/15 px-1.5 py-0.5 text-up">{tr("equips.badge")}</span>
        {tr("equips.direct")}
      </h3>
      <ul className="mt-2.5 space-y-3">
        {rows.map(({ c, zone, options }) => {
          const card = getCard(c.cardId);
          return (
            <li key={c.uid} className="flex items-start gap-2.5" onMouseEnter={() => setHighlight([c.uid])} onMouseLeave={() => setHighlight([])}>
              <button onClick={() => openDetail(card.id)} className="w-[58px] shrink-0 text-left transition-transform duration-150 hover:-translate-y-0.5">
                <ZoneChip zone={zone} className="mb-1" />
                <CardFace card={card} size="sm" className={zone === "hand" ? "ring-1 ring-hand/50" : "ring-1 ring-field/50"} />
              </button>
              <div className="min-w-0 flex-1 pt-5">
                <p className="mb-1.5 truncate text-xs font-medium">{card.name}</p>
                <ul className="space-y-1.5" onMouseLeave={() => setHighlight([c.uid])}>
                  {options.map((o) => (
                    <EquipLine key={o.cardId} monsterId={card.id} option={o} extraUids={[c.uid]} currentBonus={c.equipBonus} actionLabel={tr("equips.equip")} onApply={(equipUid) => {
                      setHighlight([]);
                      const error = useBoard.getState().play([c.uid], c.cardId, equipUid);
                      notify(error ?? card.name + " · " + tr("equips.applied", { bonus: o.bonus }), error ? "warn" : "ok");
                    }} />
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
