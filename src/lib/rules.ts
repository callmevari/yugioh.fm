/**
 * Forbidden Memories (PS1) duel rules that are not part of the card list.
 *
 * Source: the decompiled game executable and disc tables documented in
 * github.com/krystalgamer/Yu-Gi-Oh-Forbidden-Memories-Recompiled
 * (notes/research/the-game.md, sections 3 and 5.4 to 5.8, and src/game/duel_card_stat_rules.c).
 * Nothing here comes from the TCG or from other Yu-Gi-Oh! games.
 */
import ritualRaw from "@/data/rituals.json";
import { tr } from "@/i18n";
import { getCard, isMonster } from "./cards";
import type { Card } from "./types";

/* ------------------------------------------------------------------ */
/* Guardian Stars                                                      */
/* ------------------------------------------------------------------ */

export const STAR_BONUS = 500;

/** Two closed cycles; each star is strong against the next one and weak against the previous. */
export const STAR_CYCLES = [
  ["Mars", "Jupiter", "Saturn", "Uranus", "Pluto", "Neptune"],
  ["Mercury", "Sun", "Moon", "Venus"],
] as const;

export type Star = (typeof STAR_CYCLES)[number][number];
export const STARS: Star[] = STAR_CYCLES.flat();

/** Forces text (not emoji) presentation of the astronomical symbols. */
const VS = String.fromCharCode(0xfe0e);

/** Astronomical symbols and an original color per star. */
export const STAR_META: Record<Star, { symbol: string; color: string }> = {
  Mars: { symbol: "♂" + VS, color: "#f4795f" },
  Jupiter: { symbol: "♃" + VS, color: "#e9b872" },
  Saturn: { symbol: "♄" + VS, color: "#c9c38a" },
  Uranus: { symbol: "♅" + VS, color: "#6fd6cf" },
  Pluto: { symbol: "♇" + VS, color: "#b59cf7" },
  Neptune: { symbol: "♆" + VS, color: "#5ea4f7" },
  Mercury: { symbol: "☿" + VS, color: "#9fb2c8" },
  Sun: { symbol: "☉" + VS, color: "#f5cf5b" },
  Moon: { symbol: "☽" + VS, color: "#c7cdf5" },
  Venus: { symbol: "♀" + VS, color: "#f29ac0" },
};

const cycleOf = (s: Star) => STAR_CYCLES.find((c) => (c as readonly string[]).includes(s))! as readonly Star[];
/** The star this one is strong against. */
export const starBeats = (s: Star): Star => {
  const c = cycleOf(s);
  return c[(c.indexOf(s) + 1) % c.length];
};
/** The star this one is weak against. */
export const starLosesTo = (s: Star): Star => {
  const c = cycleOf(s);
  return c[(c.indexOf(s) + c.length - 1) % c.length];
};
/** Signed battle adjustment for a star facing another: +500, -500 or 0. */
export const starMatchup = (mine: Star, theirs: Star): number =>
  starBeats(mine) === theirs ? STAR_BONUS : starLosesTo(mine) === theirs ? -STAR_BONUS : 0;

export const isStar = (s: string): s is Star => (STARS as string[]).includes(s);
/** The two guardian stars of a monster (empty for non-monsters). */
export const cardStars = (card: Card): Star[] => ((card.gs ?? []) as string[]).filter(isStar);
/** The star chosen for a board card, when it is one of the two the monster really has. */
export const chosenStar = (item: { cardId: number; star?: string }): Star | null =>
  cardStars(getCard(item.cardId)).find((s) => s === item.star) ?? null;

/* ------------------------------------------------------------------ */
/* Terrain                                                             */
/* ------------------------------------------------------------------ */

export const TERRAIN_BONUS = 500;

export interface Terrain {
  /** 1 to 6, in the game's own order. 0 is the normal field. */
  id: number;
  name: string;
  /** Gloss of the name in the current language (a getter on the TERRAINS entries). */
  es: string;
  /** The field magic card that sets it. */
  cardId: number;
  color: string;
  up: string[];
  down: string[];
}

/** The complete type x terrain table of the game. Reptile is the only type no terrain touches. */
export const TERRAINS: Terrain[] = [
  { id: 1, name: "Forest", get es() { return tr("rules.terrain.1"); }, cardId: 330, color: "#63c97f", up: ["Beast-Warrior", "Beast", "Insect", "Plant"], down: [] },
  { id: 2, name: "Wasteland", get es() { return tr("rules.terrain.2"); }, cardId: 331, color: "#d2a56c", up: ["Zombie", "Dinosaur", "Rock"], down: [] },
  { id: 3, name: "Mountain", get es() { return tr("rules.terrain.3"); }, cardId: 332, color: "#a9b4c4", up: ["Dragon", "Winged Beast", "Thunder"], down: [] },
  { id: 4, name: "Sogen", get es() { return tr("rules.terrain.4"); }, cardId: 333, color: "#c3d96a", up: ["Warrior", "Beast-Warrior"], down: [] },
  { id: 5, name: "Umi", get es() { return tr("rules.terrain.5"); }, cardId: 334, color: "#5ea9f6", up: ["Fish", "Sea Serpent", "Thunder", "Aqua"], down: ["Machine", "Pyro"] },
  { id: 6, name: "Yami", get es() { return tr("rules.terrain.6"); }, cardId: 335, color: "#a48cf6", up: ["Spellcaster", "Fiend"], down: ["Fairy"] },
];

export const getTerrain = (id: number): Terrain | undefined => TERRAINS[id - 1];
export const terrainByCard = (cardId: number): Terrain | undefined => TERRAINS.find((t) => t.cardId === cardId);

/** ATK/DEF change a monster type gets on a terrain: +500, -500 or 0. */
export const terrainDeltaForType = (terrainId: number, type: string): number => {
  const t = getTerrain(terrainId);
  if (!t) return 0;
  return t.up.includes(type) ? TERRAIN_BONUS : t.down.includes(type) ? -TERRAIN_BONUS : 0;
};
export const terrainDelta = (terrainId: number, card: Card): number =>
  isMonster(card) ? terrainDeltaForType(terrainId, card.type) : 0;

export const STAT_MAX = 9999;
/** Stats are clamped to 0..9999 after modifiers, as the game does. */
export const clampStat = (n: number) => Math.max(0, Math.min(STAT_MAX, n));
export const fieldStats = (card: Card, terrainId: number, bonus = 0) => {
  const delta = terrainDelta(terrainId, card);
  return { delta, atk: clampStat(clampStat(card.atk + delta) + bonus), def: clampStat(clampStat(card.def + delta) + bonus) };
};

/* ------------------------------------------------------------------ */
/* Equips                                                              */
/* ------------------------------------------------------------------ */

const MEGAMORPH = 657;
/** Every equip adds +500 ATK and DEF; Megamorph adds +1000. Compatibility is a fixed table. */
export const equipBonus = (equipId: number) => (equipId === MEGAMORPH ? 1000 : 500);

/* ------------------------------------------------------------------ */
/* Rituals                                                             */
/* ------------------------------------------------------------------ */

export interface Ritual {
  materials: [number, number, number];
  result: number;
}
const RITUALS = ritualRaw as unknown as Record<string, Ritual>;
export const ritualFor = (cardId: number): Ritual | undefined => RITUALS[cardId];
export const ritualsUsing = (monsterId: number): number[] =>
  Object.entries(RITUALS).filter(([, r]) => r.materials.includes(monsterId)).map(([id]) => Number(id));
export const ritualProducing = (monsterId: number): number | undefined => {
  const hit = Object.entries(RITUALS).find(([, r]) => r.result === monsterId);
  return hit ? Number(hit[0]) : undefined;
};

/* ------------------------------------------------------------------ */
/* Magic, trap and ritual effects                                      */
/* ------------------------------------------------------------------ */

export type EffectCategory = "equip" | "terrain" | "heal" | "damage" | "destroy" | "weaken" | "control" | "trap" | "ritual";

/** Text is read through getters, so CATEGORY_LABEL[x] always answers in the current language. */
export const CATEGORY_LABEL: Record<EffectCategory, string> = {
  get equip() { return tr("rules.category.equip"); },
  get terrain() { return tr("rules.category.terrain"); },
  get heal() { return tr("rules.category.heal"); },
  get damage() { return tr("rules.category.damage"); },
  get destroy() { return tr("rules.category.destroy"); },
  get weaken() { return tr("rules.category.weaken"); },
  get control() { return tr("rules.category.control"); },
  get trap() { return tr("rules.category.trap"); },
  get ritual() { return tr("rules.category.ritual"); },
};

export interface Effect {
  category: EffectCategory;
  /** One-line effect, in the current language. */
  summary: string;
  /** Extra restriction or timing note. */
  note?: string;
  /** Monsters on the board this card would hit. atk is the monster's ATK on the current terrain. */
  hits?: { side: "enemy" | "both"; verb: string; test: (card: Card, atk: number) => boolean };
}

/** Effects are built when asked for (never at module load), so their text follows the language. */
type EffectMaker = () => Effect;
const cardText = (id: number) => tr("effects.card." + id);
const vDestroy = () => tr("rules.verb.destroy");
const vStop = () => tr("rules.verb.stopAttack");
const vMinus = (n: number) => tr("rules.verb.minus", { n });

const destroyType = (type: string): EffectMaker => () => ({
  category: "destroy",
  summary: tr("effects.destroyType", { type }),
  hits: { side: "enemy", verb: vDestroy(), test: (c) => c.type === type },
});
const trap = (limit: number): EffectMaker => () => ({
  category: "trap",
  summary: tr("effects.trap.summary", { limit }),
  note: tr("effects.trap.note"),
  hits: { side: "enemy", verb: vStop(), test: (_c, atk) => atk <= limit },
});
const heal = (n: number): EffectMaker => () => ({ category: "heal", summary: tr("effects.heal", { n }) });
const burn = (n: number): EffectMaker => () => ({ category: "damage", summary: tr("effects.burn", { n }) });

const EFFECTS: Record<number, EffectMaker> = {
  320: () => ({ category: "control", summary: cardText(320) }),
  329: destroyType("Dragon"),
  336: () => ({ category: "destroy", summary: cardText(336), hits: { side: "both", verb: vDestroy(), test: () => true } }),
  337: () => ({ category: "destroy", summary: cardText(337), hits: { side: "enemy", verb: vDestroy(), test: () => true } }),
  338: heal(200), 339: heal(500), 340: heal(1000), 341: heal(2000), 342: heal(5000),
  343: burn(50), 344: burn(100), 345: burn(200), 346: burn(500), 347: burn(1000),
  348: () => ({ category: "control", summary: cardText(348) }),
  349: () => ({ category: "weaken", summary: cardText(349), hits: { side: "enemy", verb: vMinus(500), test: () => true } }),
  350: () => ({ category: "control", summary: cardText(350) }),
  653: destroyType("Warrior"),
  655: () => ({ category: "weaken", summary: cardText(655) }),
  656: destroyType("Zombie"),
  660: destroyType("Machine"),
  661: () => ({ category: "destroy", summary: cardText(661), hits: { side: "enemy", verb: vDestroy(), test: (_c, atk) => atk >= 1500 } }),
  662: destroyType("Insect"),
  663: destroyType("Rock"),
  664: destroyType("Fish"),
  669: () => ({ category: "weaken", summary: cardText(669), hits: { side: "enemy", verb: vMinus(1000), test: () => true } }),
  672: () => ({ category: "control", summary: cardText(672) }),
  681: trap(500), 682: trap(1000), 683: trap(1500), 684: trap(2000), 685: trap(3000),
  686: () => ({
    category: "trap",
    summary: cardText(686),
    note: tr("effects.card.686note"),
    hits: { side: "enemy", verb: vStop(), test: () => true },
  }),
  687: () => ({ category: "trap", summary: cardText(687) }),
  688: () => ({ category: "trap", summary: cardText(688) }),
  689: () => ({ category: "trap", summary: cardText(689) }),
  690: () => ({ category: "trap", summary: cardText(690) }),
};

/** Effect of any non-monster card, or undefined for monsters. */
export function effectOf(cardId: number): Effect | undefined {
  const card = getCard(cardId);
  if (isMonster(card)) return undefined;
  if (card.type === "Equip") {
    const b = equipBonus(cardId);
    return {
      category: "equip",
      summary: tr("effects.equip.summary", { bonus: b }),
      note: tr("effects.equip.note"),
    };
  }
  const terrain = terrainByCard(cardId);
  if (terrain) {
    return {
      category: "terrain",
      summary: tr(terrain.down.length ? "effects.terrain.summaryDown" : "effects.terrain.summary", {
        terrain: terrain.name,
        up: terrain.up.join(", "),
        down: terrain.down.join(", "),
      }),
      note: tr("effects.terrain.note"),
    };
  }
  const ritual = ritualFor(cardId);
  if (ritual) {
    return {
      category: "ritual",
      summary: tr("effects.ritual.summary", { result: getCard(ritual.result).name }),
      note: tr("effects.ritual.note"),
    };
  }
  return EFFECTS[cardId]?.();
}
