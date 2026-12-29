import flat from "@/data/fusions.json";
import equipRaw from "@/data/equips.json";

/**
 * Fusion table extracted 1:1 from the game data: explicit (material, material) -> result
 * triples. Nothing is derived or inferred — if a pair is not in the table, it does not fuse.
 * The table is order-independent (each unordered pair appears at most once).
 */
const DATA = flat as number[];
export const FUSION_COUNT = DATA.length / 3;

const key = (a: number, b: number) => (a < b ? a * 1024 + b : b * 1024 + a);

const TABLE = new Map<number, number>();
const BY_RESULT = new Map<number, [number, number][]>();
const BY_MATERIAL = new Map<number, { partner: number; result: number }[]>();

for (let i = 0; i < DATA.length; i += 3) {
  const a = DATA[i], b = DATA[i + 1], r = DATA[i + 2];
  TABLE.set(key(a, b), r);
  let rs = BY_RESULT.get(r);
  if (!rs) BY_RESULT.set(r, (rs = []));
  rs.push([a, b]);
  let ma = BY_MATERIAL.get(a);
  if (!ma) BY_MATERIAL.set(a, (ma = []));
  ma.push({ partner: b, result: r });
  if (a !== b) {
    let mb = BY_MATERIAL.get(b);
    if (!mb) BY_MATERIAL.set(b, (mb = []));
    mb.push({ partner: a, result: r });
  }
}

const EMPTY: never[] = [];

/** Result card id of fusing a + b, or undefined when the pair does not fuse. */
export const fuse = (a: number, b: number): number | undefined => TABLE.get(key(a, b));
/** Every material pair that produces the given card. */
export const recipesFor = (result: number): [number, number][] => BY_RESULT.get(result) ?? EMPTY;
/** Every card the given card fuses with, and what comes out. */
export const partnersOf = (id: number): { partner: number; result: number }[] =>
  BY_MATERIAL.get(id) ?? EMPTY;

const EQUIPS = equipRaw as Record<string, number[]>;
const EQUIPS_BY_MONSTER = new Map<number, number[]>();
for (const [equip, monsters] of Object.entries(EQUIPS)) {
  for (const m of monsters) {
    let l = EQUIPS_BY_MONSTER.get(m);
    if (!l) EQUIPS_BY_MONSTER.set(m, (l = []));
    l.push(Number(equip));
  }
}
const EQUIP_SETS = new Map<number, Set<number>>(Object.entries(EQUIPS).map(([e, ms]) => [Number(e), new Set(ms)]));
/** Whether the equip table accepts this (equip, monster) pair. */
export const canEquip = (equipId: number, monsterId: number): boolean => EQUIP_SETS.get(equipId)?.has(monsterId) ?? false;
export const EQUIP_IDS = Object.keys(EQUIPS).map(Number);
export const monstersForEquip = (equipId: number): number[] => EQUIPS[equipId] ?? EMPTY;
export const equipsForMonster = (id: number): number[] => EQUIPS_BY_MONSTER.get(id) ?? EMPTY;
