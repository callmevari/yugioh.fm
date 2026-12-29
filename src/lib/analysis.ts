import { tr } from "@/i18n";
import { canEquip as fitsEquip } from "./fusions";
import { equipBonus as bonusOf } from "./rules";
import { cardStars as edgeStars, isStar as isEdgeStar, chosenStar, fieldStats as duelStats, starMatchup, type Star as EdgeStar } from "./rules";
import { getCard as duelCard } from "./cards";
import type { BoardCard as DuelCard } from "./types";
import { getCard, isMonster } from "./cards";
import { fieldStats, terrainDelta, type Terrain } from "./rules";
import type { BoardCard, Card } from "./types";

export interface SideReport {
  up: Card[];
  down: Card[];
  /** Monsters on that side, affected or not. */
  total: number;
}

export type Tone = "good" | "bad" | "mixed" | "neutral";

export interface TerrainReport {
  terrain: Terrain;
  field: SideReport;
  hand: SideReport;
  enemy: SideReport;
  verdict: { label: string; tone: Tone };
}

const side = (cards: BoardCard[], terrainId: number): SideReport => {
  const monsters = cards.map((c) => getCard(c.cardId)).filter(isMonster);
  return {
    up: monsters.filter((c) => terrainDelta(terrainId, c) > 0),
    down: monsters.filter((c) => terrainDelta(terrainId, c) < 0),
    total: monsters.length,
  };
};

/**
 * Who a terrain helps. "Mine" counts the monsters on my field and the ones still in my hand
 * (they get the bonus as soon as they are played); the enemy side is their field.
 */
export function terrainReport(terrain: Terrain, hand: BoardCard[], field: BoardCard[], enemy: BoardCard[]): TerrainReport {
  const f = side(field, terrain.id), h = side(hand, terrain.id), e = side(enemy, terrain.id);
  const mine = f.up.length + h.up.length - f.down.length - h.down.length;
  const theirs = e.up.length - e.down.length;
  const touched = f.up.length + f.down.length + h.up.length + h.down.length + e.up.length + e.down.length;
  let verdict: TerrainReport["verdict"];
  if (!touched) verdict = { label: tr("analysis.verdict.none"), tone: "neutral" };
  else if (mine > 0 && theirs > 0) verdict = { label: mine > theirs ? tr("analysis.verdict.bothMoreYou") : theirs > mine ? tr("analysis.verdict.bothMoreEnemy") : tr("analysis.verdict.both"), tone: "mixed" };
  else if (mine > 0) verdict = { label: theirs < 0 ? tr("analysis.verdict.helpsYouHurtsEnemy") : tr("analysis.verdict.helpsYou"), tone: "good" };
  else if (theirs > 0) verdict = { label: mine < 0 ? tr("analysis.verdict.helpsEnemyHurtsYou") : tr("analysis.verdict.helpsEnemy"), tone: "bad" };
  else if (mine < 0 && theirs < 0) verdict = { label: tr("analysis.verdict.hurtsBoth"), tone: "mixed" };
  else if (mine < 0) verdict = { label: tr("analysis.verdict.hurtsYou"), tone: "bad" };
  else if (theirs < 0) verdict = { label: tr("analysis.verdict.hurtsEnemy"), tone: "good" };
  else verdict = { label: tr("analysis.verdict.even"), tone: "mixed" };
  return { terrain, field: f, hand: h, enemy: e, verdict };
}

/** "1200 → 1700" style stat line for a monster on a terrain. */
export const statsOn = (card: Card, terrainId: number) => fieldStats(card, terrainId);

/**
 * One of my monsters against one enemy monster, with both guardian stars chosen.
 * The star with the advantage adds 500 to that monster's side of the comparison.
 * Margins are from my side: positive means my monster comes out ahead.
 */
export function duel(mine: DuelCard, theirs: DuelCard, terrain: number) {
  const a = chosenStar(mine), b = chosenStar(theirs);
  if (!a || !b) return null;
  const bonus = starMatchup(a, b);
  const m = duelStats(duelCard(mine.cardId), terrain, mine.equipBonus), e = duelStats(duelCard(theirs.cardId), terrain, theirs.equipBonus);
  return {
    bonus,
    /** ATK against ATK, whoever attacks. */
    atkVsAtk: m.atk + bonus - e.atk,
    /** I attack while their monster is in defense. */
    atkVsDef: m.atk + bonus - e.def,
    /** They attack while my monster is in defense. */
    defVsAtk: m.def + bonus - e.atk,
  };
}

const edgeStars0 = (s?: string): EdgeStar | null => (s && isEdgeStar(s) ? s : null);

export interface StarEdge {
  /** The star of my card involved. */
  star: EdgeStar;
  /** Enemy cards it gets +500 against (or, for risks, gives +500 to). */
  vs: { name: string; star: EdgeStar; /** False while the enemy's star is not chosen: it only holds if they use this one. */ sure: boolean }[];
}

function starSides(sign: 1 | -1, cardId: number, enemy: DuelCard[], hidden: { uid: string; star?: string }[], only?: EdgeStar | null): StarEdge[] {
  const out: StarEdge[] = [];
  for (const star of edgeStars(duelCard(cardId))) {
    if (only && star !== only) continue;
    const vs: StarEdge["vs"] = [];
    for (const e of enemy) {
      const chosen = chosenStar(e);
      for (const t of chosen ? [chosen] : edgeStars(duelCard(e.cardId))) {
        if (starMatchup(star, t) * sign > 0) vs.push({ name: duelCard(e.cardId).name, star: t, sure: chosen !== null });
      }
    }
    // A face-down card only counts once its star is known.
    for (const h of hidden) {
      const t = edgeStars0(h.star);
      if (t && starMatchup(star, t) * sign > 0) vs.push({ name: tr("analysis.faceDown"), star: t, sure: true });
    }
    if (vs.length) out.push({ star, vs });
  }
  // Certain ones first, then the star that covers more enemies.
  const sure = (e: StarEdge) => e.vs.filter((v) => v.sure).length;
  return out.sort((x, y) => sure(y) - sure(x) || y.vs.length - x.vs.length);
}

/**
 * Guardian-star advantages (+500 for me) of a card against the ENEMY FIELD, face-down cards included.
 * An enemy with a chosen star counts with that star only; otherwise both of its stars are possibilities.
 * `only` restricts it to the star already chosen for a monster on my field.
 */
export const starEdges = (cardId: number, enemy: DuelCard[], hidden: { uid: string; star?: string }[] = [], only?: EdgeStar | null) =>
  starSides(1, cardId, enemy, hidden, only);

/** The opposite: stars of my card that hand +500 to an enemy card. */
export const starRisks = (cardId: number, enemy: DuelCard[], hidden: { uid: string; star?: string }[] = [], only?: EdgeStar | null) =>
  starSides(-1, cardId, enemy, hidden, only);

export const edgeTitle = (edges: StarEdge[], risk = false) =>
  edges
    .map((e) =>
      tr(risk ? "analysis.edge.minus" : "analysis.edge.plus", {
        star: e.star,
        list: e.vs.map((v) => tr(v.sure ? "analysis.edge.vs" : "analysis.edge.vsUnsure", { name: v.name, star: v.star })).join(", "),
      }),
    )
    .join(" · ");

export interface EquipOption {
  /** One board copy of the equip (to highlight it). */
  uid: string;
  cardId: number;
  zone: "hand" | "magic";
  count: number;
  bonus: number;
}

/** Equips I hold (HAND or MAGIC & TRAP row) that the given monster accepts, per the game's table. */
export function equipsFor(monsterId: number, hand: DuelCard[], magic: DuelCard[], skip: string[] = []): EquipOption[] {
  const out = new Map<number, EquipOption>();
  for (const [zone, list] of [["magic", magic], ["hand", hand]] as const) {
    for (const c of list) {
      if (skip.includes(c.uid) || duelCard(c.cardId).type !== "Equip" || !fitsEquip(c.cardId, monsterId)) continue;
      const hit = out.get(c.cardId);
      if (hit) hit.count++;
      else out.set(c.cardId, { uid: c.uid, cardId: c.cardId, zone, count: 1, bonus: bonusOf(c.cardId) });
    }
  }
  return [...out.values()].sort((a, b) => b.bonus - a.bonus);
}

/** Stats of a monster on the given terrain after one equip. */
export function equipped(monsterId: number, bonus: number, terrain: number, currentBonus = 0) {
  const card = getCard(monsterId);
  return { from: fieldStats(card, terrain, currentBonus), ...fieldStats(card, terrain, currentBonus + bonus) };
}
