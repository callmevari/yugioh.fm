"use client";

import Link from "next/link";
import { useMemo } from "react";
import { terrainReport } from "@/lib/analysis";
import { CARDS, MONSTER_TYPES, getCard, isMonster } from "@/lib/cards";
import { canEquip, monstersForEquip } from "@/lib/fusions";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import {
  CATEGORY_LABEL, STARS, TERRAINS, cardStars, clampStat, effectOf, equipBonus, fieldStats, ritualFor, ritualProducing, ritualsUsing,
  starBeats, starLosesTo, starMatchup, terrainByCard, terrainDelta,
} from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import type { BoardCard, BoardZone, Card } from "@/lib/types";
import { Delta, Hint, StarBadge, TerrainIcon } from "./rules-ui";
import { Button, ZoneChip, rich } from "./ui";

const MONSTER_TOTAL = CARDS.filter(isMonster).length;
const TYPE_TOTALS = new Map(MONSTER_TYPES.map((t) => [t, CARDS.filter((c) => c.type === t).length]));

function Section({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-4">
      <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        {title}
        {hint}
      </h3>
      {children}
    </section>
  );
}

function CardLink({ id, className }: { id: number; className?: string }) {
  const open = useUi((s) => s.openDetail);
  return (
    <button onClick={() => open(id)} className={cx("text-left text-fg underline decoration-white/20 underline-offset-2 transition-colors hover:decoration-white/60", className)}>
      {getCard(id).name}
    </button>
  );
}

interface Slot extends BoardCard {
  zone: BoardZone;
  card: Card;
}
const toSlots = (list: BoardCard[], zone: BoardZone): Slot[] =>
  list.map((c) => ({ ...c, zone, card: getCard(c.cardId) })).filter((s) => isMonster(s.card));

function Check({ ok }: { ok: boolean }) {
  return (
    <span className={cx("grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold", ok ? "bg-up/20 text-up" : "bg-white/[0.08] text-muted")} aria-label={tr(ok ? "ui.yes" : "ui.no")}>
      {ok ? "✓" : "×"}
    </span>
  );
}

function SlotRow({ slot, ok, right }: { slot: Slot; ok: boolean; right?: React.ReactNode }) {
  return (
    <li className={cx("flex items-center gap-2 py-0.5 text-xs", !ok && "opacity-50")}>
      <Check ok={ok} />
      <ZoneChip zone={slot.zone} />
      <CardLink id={slot.cardId} className={cx("min-w-0 flex-1 truncate", !ok && "line-through decoration-white/25")} />
      {right}
    </li>
  );
}

function MonsterRules({ card }: { card: Card }) {
  const enemy = useBoard((s) => s.enemy);
  const terrain = useBoard((s) => s.terrain);
  const stars = cardStars(card);
  const up = TERRAINS.filter((t) => terrainDelta(t.id, card) > 0);
  const down = TERRAINS.filter((t) => terrainDelta(t.id, card) < 0);
  const madeBy = ritualProducing(card.id);
  const usedIn = ritualsUsing(card.id);
  const foes = toSlots(enemy, "enemy");
  // Face-down enemy cards count too, once the star they show is known.
  const hidden = useBoard((s) => s.hidden);
  const faceDown = hidden.flatMap((h) => { const star = STARS.find((s) => s === h.star); return star ? [{ uid: h.uid, star }] : []; });
  return (
    <>
      <Section title={tr("cardRules.stars.title")} hint={<Hint href="/mechanics/stars" text={tr("cardRules.stars.hint")} />}>
        <ul className="space-y-2">
          {stars.map((s, i) => (
            <li key={s + i} className="grid grid-cols-[108px_1fr] items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-white/[0.02] px-3 py-2">
              <StarBadge star={s} size="lg" />
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">{rich(tr("cardRules.stars.beats"), { star: <StarBadge star={starBeats(s)} size="sm" /> })} <Delta value={500} /></span>
                <span className="inline-flex items-center gap-1.5">{rich(tr("cardRules.stars.loses"), { star: <StarBadge star={starLosesTo(s)} size="sm" /> })} <Delta value={-500} /></span>
              </span>
            </li>
          ))}
        </ul>
        {foes.length + faceDown.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] text-muted">{tr("cardRules.stars.vsEnemy")}</p>
            <ul className="space-y-1.5">
              {foes.map((f) => {
                const fs = cardStars(f.card);
                return (
                  <li key={f.uid} className="rounded-lg bg-white/[0.03] px-2.5 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <ZoneChip zone="enemy" />
                      <CardLink id={f.cardId} className="min-w-0 flex-1 truncate" />
                      <span className="font-mono text-[10.5px] tnum text-muted">{fieldStats(f.card, terrain).atk + " / " + fieldStats(f.card, terrain).def}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                      {stars.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                          <StarBadge star={s} size="sm" name={false} />
                          {fs.map((t) => {
                            const v = starMatchup(s, t);
                            return (
                              <span key={t} className={cx("inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[10px] tnum", v > 0 ? "bg-up/15 text-up" : v < 0 ? "bg-down/15 text-down" : "bg-white/[0.05] text-faint")}>
                                <StarBadge star={t} size="sm" name={false} />
                                {v > 0 ? "+500" : v < 0 ? "−500" : "0"}
                              </span>
                            );
                          })}
                        </span>
                      ))}
                    </div>
                  </li>
                );
              })}
              {faceDown.map((f) => (
                <li key={f.uid} data-sheet-hidden className="rounded-lg bg-white/[0.03] px-2.5 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <ZoneChip zone="enemy" />
                    <span className="min-w-0 flex-1 truncate">{tr("battle.hidden.name")}</span>
                    <StarBadge star={f.star} size="sm" />
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                    {stars.map((s) => {
                      const v = starMatchup(s, f.star);
                      return (
                        <span key={s} className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                          <StarBadge star={s} size="sm" name={false} />
                          <span className={cx("inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[10px] tnum", v > 0 ? "bg-up/15 text-up" : v < 0 ? "bg-down/15 text-down" : "bg-white/[0.05] text-faint")}>
                            <StarBadge star={f.star} size="sm" name={false} />
                            {v > 0 ? "+500" : v < 0 ? "−500" : "0"}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>
      <Section title={tr("cardRules.terrain.title")} hint={<Hint href="/mechanics/terrain" text={tr("cardRules.terrain.hint")} />}>
        {up.length + down.length === 0 ? (
          <p className="text-xs text-muted">{tr("cardRules.terrain.none", { type: card.type })}</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {[...up, ...down].map((t) => (
              <span key={t.id} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px]" style={{ color: t.color }} title={t.es}>
                <TerrainIcon id={t.id} className="h-3.5 w-3.5" />
                {t.name}
                <Delta value={terrainDelta(t.id, card)} />
              </span>
            ))}
          </div>
        )}
      </Section>
      {(madeBy !== undefined || usedIn.length > 0) && (
        <Section title={tr("cardRules.rituals.title")}>
          <ul className="space-y-1 text-xs text-muted">
            {madeBy !== undefined && <li>{rich(tr("cardRules.rituals.summonedWith"), { card: <CardLink id={madeBy} /> })}</li>}
            {usedIn.map((r) => <li key={r}>{rich(tr("cardRules.rituals.sacrificeFor"), { ritual: <CardLink id={r} />, result: <CardLink id={ritualFor(r)!.result} /> })}</li>)}
          </ul>
        </Section>
      )}
    </>
  );
}

function SupportRules({ card }: { card: Card }) {
  const hand = useBoard((s) => s.hand);
  const field = useBoard((s) => s.field);
  const enemy = useBoard((s) => s.enemy);
  const terrain = useBoard((s) => s.terrain);
  const setBoard = useBoard((s) => s.set);
  const effect = effectOf(card.id);
  const mine = useMemo(() => [...toSlots(field, "field"), ...toSlots(hand, "hand")], [field, hand]);
  const theirs = useMemo(() => toSlots(enemy, "enemy"), [enemy]);
  const isEquip = card.type === "Equip";
  const compat = useMemo(() => (isEquip ? monstersForEquip(card.id) : []), [card.id, isEquip]);
  const byType = useMemo(() => {
    const m = new Map<string, number>();
    for (const id of compat) m.set(getCard(id).type, (m.get(getCard(id).type) ?? 0) + 1);
    return m;
  }, [compat]);
  const t = terrainByCard(card.id);
  const ritual = ritualFor(card.id);
  if (!effect) return null;

  return (
    <>
      <Section title={tr("cardRules.effect.title", { category: CATEGORY_LABEL[effect.category] })} hint={<Hint href="/mechanics/magic" text={tr("cardRules.effect.hint")} />}>
        <p className="text-[13px] leading-relaxed text-fg/90">{effect.summary}</p>
        {effect.note && <p className="mt-1.5 text-xs leading-relaxed text-muted">{effect.note}</p>}
      </Section>

      {isEquip && (
        <>
          <Section title={tr("cardRules.onBoard")}>
            {mine.length === 0 ? (
              <p className="text-xs text-muted">{tr("cardRules.equip.empty")}</p>
            ) : (
              <ul>
                {[...mine].sort((a, b) => Number(canEquip(card.id, b.cardId)) - Number(canEquip(card.id, a.cardId))).map((m) => {
                  const ok = canEquip(card.id, m.cardId);
                  const base = fieldStats(m.card, m.zone === "field" ? terrain : 0, m.equipBonus).atk;
                  return (
                    <SlotRow key={m.uid} slot={m} ok={ok} right={ok ? (
                      <span className="shrink-0 font-mono text-[10.5px] tnum text-muted">{base + "→"}<span className="font-semibold text-up">{clampStat(base + equipBonus(card.id))}</span></span>
                    ) : <span className="shrink-0 text-[10.5px] text-faint">{tr("cardRules.equip.notCompatible")}</span>} />
                  );
                })}
              </ul>
            )}
          </Section>
          <Section title={tr("cardRules.equip.compatTitle", { n: compat.length, total: MONSTER_TOTAL })}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {MONSTER_TYPES.map((type) => {
                const n = byType.get(type) ?? 0, total = TYPE_TOTALS.get(type) ?? 0;
                return (
                  <li key={type} className={cx("text-[11px]", n === 0 && "opacity-40")}>
                    <span className="flex justify-between gap-2">
                      <span className="truncate text-fg/85">{type}</span>
                      <span className="font-mono tnum text-muted">{n + "/" + total}</span>
                    </span>
                    <span className="mt-0.5 block h-1 overflow-hidden rounded-full bg-white/[0.07]">
                      <span className={cx("block h-full rounded-full", n === total ? "bg-up" : "bg-hand")} style={{ width: (total ? (n / total) * 100 : 0) + "%" }} />
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2.5 text-[11px] text-faint">{tr("cardRules.equip.perCard")}</p>
          </Section>
        </>
      )}

      {t && (() => {
        const r = terrainReport(t, hand, field, enemy);
        return (
          <Section title={tr("cardRules.onBoard")}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={cx("rounded px-1.5 py-0.5 text-[10px] font-semibold", r.verdict.tone === "good" ? "bg-up/15 text-up" : r.verdict.tone === "bad" ? "bg-down/15 text-down" : r.verdict.tone === "mixed" ? "bg-gold/15 text-gold" : "bg-white/[0.06] text-muted")}>{r.verdict.label}</span>
              <span className="text-[11px] text-muted">
                {tr("cardRules.terrain.tally", { up: r.field.up.length + r.hand.up.length, down: r.field.down.length + r.hand.down.length, enemyUp: r.enemy.up.length, enemyDown: r.enemy.down.length })}
              </span>
              <Button variant="outline" className="ml-auto" onClick={() => setBoard({ terrain: terrain === t.id ? 0 : t.id })}>
                {tr(terrain === t.id ? "cardRules.terrain.remove" : "cardRules.terrain.simulate")}
              </Button>
            </div>
            <ul className="mt-2">
              {[...mine, ...theirs].filter((m) => terrainDelta(t.id, m.card) !== 0).map((m) => (
                <SlotRow key={m.uid} slot={m} ok right={<Delta value={terrainDelta(t.id, m.card)} />} />
              ))}
            </ul>
          </Section>
        );
      })()}

      {ritual && (
        <Section title={tr("cardRules.sacrifices.title")}>
          <ul className="space-y-1">
            {(() => {
              const used = new Set<string>();
              return ritual.materials.map((id, i) => {
                const hit = toSlots(field, "field").find((p) => p.cardId === id && !used.has(p.uid));
                if (hit) used.add(hit.uid);
                return (
                  <li key={i} className="flex items-center gap-2 text-xs">
                    <Check ok={!!hit} />
                    <CardLink id={id} className="min-w-0 flex-1 truncate" />
                    <span className="text-[10.5px] text-faint">{tr(hit ? "cardRules.sacrifices.onField" : "cardRules.sacrifices.missing")}</span>
                  </li>
                );
              });
            })()}
          </ul>
          <p className="mt-2.5 text-xs text-muted">{rich(tr("cardRules.sacrifices.summons"), { card: <CardLink id={ritual.result} /> })}</p>
        </Section>
      )}

      {effect.hits && (() => {
        const hits = effect.hits;
        const targets = [...theirs, ...(hits.side === "both" ? toSlots(field, "field") : [])];
        return (
          <Section title={tr("cardRules.onBoard")}>
            {targets.length === 0 ? (
              <p className="text-xs text-muted">{tr("cardRules.hits.empty")}</p>
            ) : (
              <ul>
                {targets.map((m) => {
                  const atk = fieldStats(m.card, terrain, m.equipBonus).atk;
                  return <SlotRow key={m.uid} slot={m} ok={hits.test(m.card, atk)} right={<span className="shrink-0 font-mono text-[10.5px] tnum text-muted">{"ATK " + atk}</span>} />;
                })}
              </ul>
            )}
          </Section>
        );
      })()}

      <div className="px-5 pb-3">
        <Link href="/mechanics/magic" className="text-[11px] text-muted underline decoration-white/20 underline-offset-2 hover:text-fg">{tr("cardRules.allSupport")}</Link>
      </div>
    </>
  );
}

/** Contextual mechanics for a card: stars and terrains for monsters, effect and board impact for the rest. */
export function CardRules({ card }: { card: Card }) {
  return isMonster(card) ? <MonsterRules card={card} /> : <SupportRules card={card} />;
}
