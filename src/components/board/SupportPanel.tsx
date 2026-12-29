"use client";

import { useMemo } from "react";
import { terrainReport } from "@/lib/analysis";
import { getCard, isMonster } from "@/lib/cards";
import { canEquip } from "@/lib/fusions";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { CATEGORY_LABEL, clampStat, effectOf, equipBonus, fieldStats, ritualFor, terrainByCard } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import type { BoardCard, BoardZone, Card } from "@/lib/types";
import { CardLine } from "../CardFace";
import { Button, Empty, ZoneChip } from "../ui";

interface Slot extends BoardCard {
  zone: BoardZone;
  card: Card;
}

function Row({ slot, ok, children }: { slot: Slot; ok: boolean; children?: React.ReactNode }) {
  const setHighlight = useUi((s) => s.setHighlight);
  const openDetail = useUi((s) => s.openDetail);
  return (
    <li>
      <button
        onClick={() => openDetail(slot.cardId)}
        onMouseEnter={() => setHighlight([slot.uid])}
        onMouseLeave={() => setHighlight([])}
        className={cx("flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs transition-colors hover:bg-white/[0.05]", !ok && "opacity-45")}
      >
        <span className={cx("grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold", ok ? "bg-up/20 text-up" : "bg-white/[0.08] text-muted")} aria-label={ok ? tr("support.yes") : tr("support.no")}>
          {ok ? "✓" : "×"}
        </span>
        <ZoneChip zone={slot.zone} />
        <span className={cx("min-w-0 flex-1 truncate", ok ? "text-fg/90" : "text-muted line-through decoration-white/20")}>{slot.card.name}</span>
        {children}
      </button>
    </li>
  );
}

function Block({ card, count, badge, children }: { card: Card; count: number; badge: string; children: React.ReactNode }) {
  const openDetail = useUi((s) => s.openDetail);
  const effect = effectOf(card.id);
  return (
    <li className="animate-rise rounded-xl border border-line bg-panel p-3">
      <div className="flex items-center gap-2">
        <button onClick={() => openDetail(card.id)} className="flex min-w-0 flex-1 rounded-lg transition-colors hover:bg-white/[0.04]">
          <CardLine card={card} right={<span className="shrink-0 rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-semibold text-fg/80">{badge}</span>} />
        </button>
        {count > 1 && <span className="font-mono text-[11px] tnum text-muted">{"×" + count}</span>}
      </div>
      {effect && <p className="mt-2 text-xs leading-relaxed text-muted">{effect.summary}</p>}
      {children}
    </li>
  );
}

/** What every equip, magic, trap and ritual in HAND or on the MAGIC & TRAP row would do on the current board. */
export function SupportPanel() {
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const enemy = useBoard((s) => s.enemy);
  const magic = useBoard((s) => s.magic);
  const terrain = useBoard((s) => s.terrain);
  const set = useBoard((s) => s.set);

  const support = useMemo(() => {
    const seen = new Map<number, number>();
    // Cards already laid on the MAGIC & TRAP row first, then the ones still in hand.
    for (const c of [...magic, ...hand]) if (!isMonster(getCard(c.cardId))) seen.set(c.cardId, (seen.get(c.cardId) ?? 0) + 1);
    return [...seen].map(([id, count]) => ({ card: getCard(id), count }));
  }, [hand, magic]);

  const slots = (list: BoardCard[], zone: BoardZone): Slot[] => list.map((c) => ({ ...c, zone, card: getCard(c.cardId) })).filter((s) => isMonster(s.card));
  const mine = [...slots(field, "field"), ...slots(hand, "hand")];
  const theirs = slots(enemy, "enemy");

  if (support.length === 0) {
    return (
      <Empty title={tr("support.empty.title")}>
        {tr("support.empty.body")}
      </Empty>
    );
  }

  return (
    <ul className="space-y-2">
      {support.map(({ card, count }) => {
        const effect = effectOf(card.id);
        if (card.type === "Equip") {
          const bonus = equipBonus(card.id);
          const ok = mine.filter((m) => canEquip(card.id, m.cardId));
          return (
            <Block key={card.id} card={card} count={count} badge={"+" + bonus}>
              {mine.length === 0 ? (
                <p className="mt-2 text-[11px] text-faint">{tr("support.equip.addMonsters")}</p>
              ) : (
                <>
                  <p className="mt-2.5 text-[11px] font-medium uppercase tracking-wider text-faint">
                    {ok.length ? tr("support.equip.compatible", { ok: ok.length, total: mine.length }) : tr("support.equip.none")}
                  </p>
                  <ul className="mt-1">
                    {[...ok, ...mine.filter((m) => !ok.includes(m))].map((m) => {
                      const good = ok.includes(m);
                      const s = fieldStats(m.card, m.zone === "field" ? terrain : 0, m.equipBonus);
                      return (
                        <Row key={m.uid} slot={m} ok={good}>
                          {good && (
                            <span className="shrink-0 font-mono text-[10.5px] tnum text-muted">
                              {s.atk + "→"}<span className="font-semibold text-up">{clampStat(s.atk + bonus)}</span>
                            </span>
                          )}
                        </Row>
                      );
                    })}
                  </ul>
                </>
              )}
            </Block>
          );
        }
        const t = terrainByCard(card.id);
        if (t) {
          const r = terrainReport(t, hand, field, enemy);
          const tone = r.verdict.tone === "good" ? "bg-up/15 text-up" : r.verdict.tone === "bad" ? "bg-down/15 text-down" : r.verdict.tone === "mixed" ? "bg-gold/15 text-gold" : "bg-white/[0.06] text-muted";
          return (
            <Block key={card.id} card={card} count={count} badge={tr("support.terrain.badge")}>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className={cx("rounded px-1.5 py-0.5 text-[10px] font-semibold", tone)}>{r.verdict.label}</span>
                <span className="text-[11px] text-muted">
                  {tr("support.terrain.counts", { myUp: r.field.up.length + r.hand.up.length, myDown: r.field.down.length + r.hand.down.length, enemyUp: r.enemy.up.length, enemyDown: r.enemy.down.length })}
                </span>
                <Button variant="outline" className="ml-auto !px-2 !py-1" onClick={() => set({ terrain: terrain === t.id ? 0 : t.id })}>
                  {terrain === t.id ? tr("support.terrain.remove") : tr("support.terrain.simulate")}
                </Button>
              </div>
            </Block>
          );
        }
        const ritual = ritualFor(card.id);
        if (ritual) {
          const pool = slots(field, "field");
          const used = new Set<string>();
          const have = ritual.materials.map((id) => {
            const hit = pool.find((p) => p.cardId === id && !used.has(p.uid));
            if (hit) used.add(hit.uid);
            return { id, hit };
          });
          const ready = have.every((h) => h.hit);
          return (
            <Block key={card.id} card={card} count={count} badge="Ritual">
              <p className={cx("mt-2.5 text-[11px] font-medium uppercase tracking-wider", ready ? "text-up" : "text-faint")}>
                {ready ? tr("support.ritual.ready") : tr("support.ritual.progress", { count: have.filter((h) => h.hit).length })}
              </p>
              <ul className="mt-1 space-y-0.5">
                {have.map((h, i) => (
                  <li key={i} className={cx("flex items-center gap-2 px-1.5 py-0.5 text-xs", !h.hit && "opacity-55")}>
                    <span className={cx("grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold", h.hit ? "bg-up/20 text-up" : "bg-white/[0.08] text-muted")}>{h.hit ? "✓" : "×"}</span>
                    <span className="truncate text-fg/90">{getCard(h.id).name}</span>
                  </li>
                ))}
              </ul>
            </Block>
          );
        }
        const hits = effect?.hits;
        const targets = hits ? [...theirs, ...(hits.side === "both" ? slots(field, "field") : [])] : [];
        const struck = hits ? targets.filter((m) => hits.test(m.card, fieldStats(m.card, terrain, m.equipBonus).atk)) : [];
        return (
          <Block key={card.id} card={card} count={count} badge={effect ? CATEGORY_LABEL[effect.category] : card.type}>
            {hits && (
              targets.length === 0 ? (
                <p className="mt-2 text-[11px] text-faint">{tr("support.hits.loadEnemy")}</p>
              ) : (
                <>
                  <p className="mt-2.5 text-[11px] font-medium uppercase tracking-wider text-faint">
                    {struck.length ? tr("support.hits.struck", { verb: hits.verb, count: struck.length, total: targets.length }) : tr("support.hits.none")}
                  </p>
                  <ul className="mt-1">
                    {[...struck, ...targets.filter((m) => !struck.includes(m))].map((m) => (
                      <Row key={m.uid} slot={m} ok={struck.includes(m)}>
                        <span className="shrink-0 font-mono text-[10.5px] tnum text-muted">{"ATK " + fieldStats(m.card, terrain, m.equipBonus).atk}</span>
                      </Row>
                    ))}
                  </ul>
                </>
              )
            )}
          </Block>
        );
      })}
    </ul>
  );
}
