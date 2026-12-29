/**
 * Data + rules self-check. Run with: npx tsx scripts/verify.ts [path-to-source-triples.json]
 */
import { join } from "node:path";
import { useBoard, useUi } from "../src/lib/store";
import { LOCALES, allKeys, tr, useLocale } from "../src/i18n";
import { duel, equipped, equipsFor, starEdges, starRisks } from "../src/lib/analysis";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CARDS, cardBySlug, cardSlug, getCard, isMonster } from "../src/lib/cards";
import { findCombos, sortCombos } from "../src/lib/engine";
import { EQUIP_IDS, FUSION_COUNT, canEquip, fuse, monstersForEquip, partnersOf, recipesFor } from "../src/lib/fusions";
import { terrainReport } from "../src/lib/analysis";
import {
  STARS, TERRAINS, cardStars, effectOf, equipBonus, fieldStats, ritualFor, starMatchup, terrainDeltaForType, type Star,
} from "../src/lib/rules";

let failed = 0;
const ok = (cond: boolean, msg: string) => { if (!cond) { failed++; console.error("FAIL", msg); } else console.log("ok  ", msg); };
const byName = (n: string) => { const c = CARDS.find((x) => x.name === n); if (!c) throw new Error("no card " + n); return c.id; };

ok(CARDS.length === 722, "722 cards");
ok(CARDS.every((c, i) => c.id === i + 1), "ids are contiguous 1..722");
ok(CARDS.filter(isMonster).length === 621, "621 monsters");
ok(FUSION_COUNT === 25131, "25131 fusion entries (disc table)");

const src = process.argv[2];
if (src) {
  const triples = JSON.parse(readFileSync(src, "utf8")) as [number, number, number][];
  ok(triples.every(([a, b, r]) => fuse(a, b) === r && fuse(b, a) === r), "every source triple resolves identically in both orders");
  let total = 0;
  for (const c of CARDS) total += recipesFor(c.id).length;
  ok(total === triples.length, "reverse index covers every triple exactly once");
}
let pairs = 0;
for (let a = 1; a <= 722; a++) for (let b = a; b <= 722; b++) if (fuse(a, b) !== undefined) pairs++;
ok(pairs === FUSION_COUNT, "no pair outside the table fuses (" + pairs + ")");
ok(CARDS.every((c) => partnersOf(c.id).every((p) => fuse(c.id, p.partner) === p.result)), "partner index is consistent");

const mk = (ids: number[], p: string) => ids.map((cardId, i) => ({ uid: p + i, cardId }));
const [x] = recipesFor(byName("Twin-headed Thunder Dragon"));
ok(!!x, "Twin-headed Thunder Dragon has recipes");
const direct = findCombos(mk([x[0], x[1]], "h"), [], { chains: true });
ok(direct.length === 1 && direct[0].kind === "hand", "hand + hand pair found once");
const mixed = findCombos(mk([x[1]], "h"), mk([x[0]], "f"), { chains: true });
ok(mixed.length === 1 && mixed[0].kind === "mixed" && mixed[0].materials[0].zone === "field", "field + hand: field card is the base");
const ff = findCombos([], mk([x[0], x[1]], "f"), { chains: true });
ok(ff.length === 0, "two monsters on the field never fuse with each other");
const dup = findCombos(mk([x[0], x[0], x[1], x[1]], "h"), [], { chains: false });
ok(dup.filter((c) => c.result === direct[0].result && c.materials.length === 2).length === 1, "duplicates do not duplicate results");

// brute-force cross-check of chains on random boards
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const monsters = CARDS.filter(isMonster).map((c) => c.id);
let chainsSeen = 0, mismatch = 0;
for (let t = 0; t < 300; t++) {
  const hand = mk(Array.from({ length: 5 }, () => monsters[Math.floor(rnd() * monsters.length)]), "h");
  const field = mk(Array.from({ length: 3 }, () => monsters[Math.floor(rnd() * monsters.length)]), "f");
  const combos = findCombos(hand, field, { chains: true });
  for (const c of combos) {
    let cur = c.materials[0].cardId;
    c.materials.slice(1).forEach((m, i) => { const r = fuse(cur, m.cardId); if (r !== c.steps[i]) mismatch++; cur = r ?? -1; });
    if (cur !== c.result) mismatch++;
    if (new Set(c.materials.map((m) => m.uid)).size !== c.materials.length) mismatch++;
    if (c.materials.slice(1).some((m) => m.zone !== "hand")) mismatch++;
    if (c.materials.filter((m) => m.zone === "field").length > 1) mismatch++;
    if (c.steps.length > 1) chainsSeen++;
  }
  const reach = new Set<number>();
  const walk = (cur: number, used: Set<string>, n: number) => {
    if (n >= 5) return;
    for (const h of hand) { if (used.has(h.uid)) continue; const r = fuse(cur, h.cardId); if (r === undefined) continue; reach.add(r); walk(r, new Set(used).add(h.uid), n + 1); }
  };
  for (const h of hand) walk(h.cardId, new Set([h.uid]), 1);
  for (const f of field) walk(f.cardId, new Set(), 0);
  const got = new Set(combos.map((c) => c.result));
  if (reach.size !== got.size || [...reach].some((r) => !got.has(r))) mismatch++;
  const s = sortCombos(combos, "atk");
  for (let i = 1; i < s.length; i++) if (getCard(s[i - 1].result).atk < getCard(s[i].result).atk) mismatch++;
}
ok(mismatch === 0, "300 random boards: every chain replays against the table, reachable set matches brute force, ATK order holds");
ok(chainsSeen > 0, "multi-step chains exercised (" + chainsSeen + ")");

/* ---- rules cross-checked against the decompiled game ---- */

// Fusions the game documentation names explicitly.
ok(fuse(byName("Thunder Dragon"), byName("Thunder Dragon")) === byName("Twin-headed Thunder Dragon"), "Thunder Dragon + Thunder Dragon = Twin-headed Thunder Dragon");
ok(fuse(byName("Time Wizard"), byName("Baby Dragon")) === byName("Thousand Dragon"), "Time Wizard + Baby Dragon = Thousand Dragon");
ok(fuse(byName("Summoned Skull"), byName("Koumori Dragon")) !== byName("Cocoon of Evolution"), "pair that only existed in the reference site is gone");
ok(fuse(byName("Bolt Escargot"), byName("Skelgon")) === byName("Twin-headed Thunder Dragon"), "pair missing from the reference site is present");

// Guardian stars: port of the disc's own arithmetic (ids 1-6 and 7-10 are the two cycles).
const STAR_ID: Record<Star, number> = { Mars: 1, Jupiter: 2, Saturn: 3, Uranus: 4, Pluto: 5, Neptune: 6, Mercury: 7, Sun: 8, Moon: 9, Venus: 10 };
const retail = (a0: number, a1: number): number => {
  let v1: number;
  a0 -= 7;
  if (a0 >= 0) { a1 -= 7; if (a1 < 0) return 0; v1 = 4; } else { v1 = 6; a1 -= 1; a0 += v1; if (a1 >= v1) return 0; }
  a0 += 1; if (a0 >= v1) a0 = 0;
  if (a0 === a1) return 500;
  a0 -= 2; if (a0 < 0) a0 += v1;
  if (a0 === a1) return -500;
  return 0;
};
ok(STARS.every((a) => STARS.every((b) => starMatchup(a, b) === retail(STAR_ID[a], STAR_ID[b]))), "all 100 star matchups equal the game's arithmetic");
ok(starMatchup("Sun", "Moon") === 500 && starMatchup("Moon", "Sun") === -500 && starMatchup("Mars", "Sun") === 0, "Sun beats Moon; cycles never cross");
ok(starMatchup("Neptune", "Mars") === 500 && starMatchup("Venus", "Mercury") === 500, "cycles wrap around");
const mons = CARDS.filter(isMonster);
ok(mons.every((c) => cardStars(c).length === 2), "every monster has two valid guardian stars");
const cyc = (s: Star) => (STAR_ID[s] <= 6 ? 0 : 1);
ok(mons.filter((c) => cyc(cardStars(c)[0]) === cyc(cardStars(c)[1])).length === 181, "181 monsters have both stars in the same cycle (matches the game notes)");

// Terrain: the full type x terrain table as read from the executable.
const TABLE: Record<string, string> = {
  Dragon: "..+...", Spellcaster: ".....+", Zombie: ".+....", Warrior: "...+..", "Beast-Warrior": "+..+..", Beast: "+.....",
  "Winged Beast": "..+...", Fiend: ".....+", Fairy: ".....-", Insect: "+.....", Dinosaur: ".+....", Reptile: "......", Fish: "....+.",
  "Sea Serpent": "....+.", Machine: "....-.", Thunder: "..+.+.", Aqua: "....+.", Pyro: "....-.", Rock: ".+....", Plant: "+.....",
};
ok(Object.keys(TABLE).length === 20 && new Set(mons.map((c) => c.type)).size === 20 && mons.every((c) => c.type in TABLE), "20 monster types, all in the terrain table");
ok(Object.entries(TABLE).every(([type, row]) => [...row].every((ch, i) => terrainDeltaForType(i + 1, type) === (ch === "+" ? 500 : ch === "-" ? -500 : 0))), "all 120 terrain cells match");
ok(TERRAINS.map((t) => getCard(t.cardId).name).join() === "Forest,Wasteland,Mountain,Sogen,Umi,Yami", "terrain ids map to the six field cards");
const liquid = fieldStats(getCard(byName("Liquid Beast")), 5);
ok(liquid.atk === 1450 && liquid.def === 1300, "Liquid Beast on Umi reads 1450/1300");
ok(fieldStats(getCard(byName("Blue-eyes White Dragon")), 3).atk === 3500 && fieldStats(getCard(byName("Blue-eyes White Dragon")), 5).atk === 3000, "Blue-eyes: +500 on Mountain, untouched on Umi");
const b = (ids: number[], p: string) => ids.map((cardId, i) => ({ uid: p + i, cardId }));
const rep = terrainReport(TERRAINS[4], [], b([byName("Liquid Beast")], "f"), b([byName("Thunder Dragon"), byName("Cyber Soldier")], "e"));
ok(rep.field.up.length === 1 && rep.enemy.up.length === 1 && rep.enemy.down.length === 1, "Umi report: Aqua up for me, Thunder up and Machine down for the enemy");
ok(terrainReport(TERRAINS[5], [], b([byName("Dark Magician")], "f"), b([byName("Petit Angel")], "e")).verdict.label === "Te favorece y lo perjudica", "Yami: my Spellcaster up, enemy Fairy down");

// Equips: 34 equips, 4041 accepted pairs, +500 (+1000 Megamorph).
ok(EQUIP_IDS.length === 34 && EQUIP_IDS.reduce((n, e) => n + monstersForEquip(e).length, 0) === 4041, "34 equips, 4041 accepted pairs");
ok(monstersForEquip(byName("Megamorph")).length === 621 && monstersForEquip(byName("Legendary Sword")).length === 63, "Megamorph fits 621 monsters, Legendary Sword 63");
ok(equipBonus(byName("Megamorph")) === 1000 && equipBonus(byName("Legendary Sword")) === 500, "equip bonus +500, Megamorph +1000");
const celtic = getCard(byName("Celtic Guardian"));
ok(canEquip(byName("Legendary Sword"), celtic.id) && celtic.atk + 500 === 1900 && celtic.def + 500 === 1700, "Celtic Guardian + Legendary Sword reads 1900/1700");
ok(!canEquip(byName("Legendary Sword"), byName("Blue-eyes White Dragon")) && !canEquip(byName("Dragon Treasure"), celtic.id), "incompatible pairs are rejected");
ok(EQUIP_IDS.every((e) => getCard(e).type === "Equip") && CARDS.filter((c) => c.type === "Equip").length === 34, "equip table keys are exactly the Equip cards");

// Rituals and effects.
const rit = (n: string) => ritualFor(byName(n))!;
ok(rit("Black Luster Ritual").materials.map((m) => getCard(m).name).sort().join() === "Beaver Warrior,Gaia the Fierce Knight,Kuriboh" && getCard(rit("Black Luster Ritual").result).name === "Black Luster Soldier", "Black Luster Ritual recipe");
ok(rit("Ultimate Dragon").materials.every((m) => m === 1) && rit("Ultimate Dragon").result === byName("Blue-eyes Ultimate Dragon"), "Ultimate Dragon = three Blue-eyes");
ok(getCard(rit("Dark Magic Ritual").result).name === "Magician of Black Chaos", "Dark Magic Ritual makes Magician of Black Chaos");
ok(CARDS.filter((c) => c.type === "Ritual").every((c) => !!ritualFor(c.id)) && CARDS.filter((c) => c.type === "Ritual").length === 24, "all 24 rituals have a recipe");
ok(CARDS.filter((c) => !isMonster(c)).every((c) => !!effectOf(c.id)) && CARDS.filter((c) => !isMonster(c)).length === 101, "all 101 support cards have an effect entry");
const hit = (n: string, target: string, atk?: number) => { const c = getCard(byName(target)); return effectOf(byName(n))!.hits!.test(c, atk ?? c.atk); };
ok(hit("Crush Card", "Blue-eyes White Dragon") && !hit("Crush Card", "Kuriboh") && hit("Crush Card", "Kuriboh", 1500), "Crush Card: ATK 1500 or more");
ok(hit("Bear Trap", "Kuriboh") && hit("Bear Trap", "Kuriboh", 1500) && !hit("Bear Trap", "Kuriboh", 1600) && hit("Widespread Ruin", "Blue-eyes White Dragon"), "trap thresholds are inclusive; Widespread Ruin stops any attacker");
ok(hit("Dragon Capture Jar", "Blue-eyes White Dragon") && !hit("Dragon Capture Jar", "Kuriboh") && hit("Eternal Rest", "Dragon Zombie") && hit("Stain Storm", "Cyber Soldier"), "type destroyers hit their own type only");
ok(effectOf(byName("Dark Hole"))!.hits!.side === "both" && effectOf(byName("Raigeki"))!.hits!.side === "enemy", "Dark Hole hits both fields, Raigeki only the enemy");

// Playing a fusion on the board.
{
  const st = () => useBoard.getState();
  const tw = byName("Time Wizard"), bd = byName("Baby Dragon"), td = byName("Thousand Dragon"), ku = byName("Kuriboh");
  st().clear();
  st().add("hand", tw); st().add("hand", bd); st().add("hand", ku);
  let c = findCombos(st().hand, st().field, { chains: true }).find((x) => x.result === td)!;
  ok(st().play(c.materials.map((m) => m.uid), c.result) === null && st().hand.length === 1 && st().hand[0].cardId === ku && st().field.length === 1 && st().field[0].cardId === td, "hand fusion: materials leave the hand, result lands on the field, other cards stay");
  st().undoPlay();
  ok(st().hand.length === 3 && st().field.length === 0, "undo restores the board");
  st().clear();
  st().add("field", ku); st().add("field", bd); st().add("field", ku); st().add("hand", tw);
  c = findCombos(st().hand, st().field, { chains: true }).find((x) => x.result === td && x.kind === "mixed")!;
  ok(st().play(c.materials.map((m) => m.uid), c.result) === null && st().field.map((x) => x.cardId).join() === [ku, td, ku].join() && st().hand.length === 0, "field + hand fusion: result keeps the field monster's slot");
  st().clear();
  for (let i = 0; i < 5; i++) st().add("field", ku);
  st().add("hand", tw); st().add("hand", bd);
  c = findCombos(st().hand, [], { chains: true }).find((x) => x.result === td)!;
  ok(typeof st().play(c.materials.map((m) => m.uid), c.result) === "string" && st().hand.length === 2, "full field blocks a hand fusion and changes nothing");
  st().clear();
}

// MAGIC & TRAP row: non-monster cards on the board.
{
  const st = () => useBoard.getState();
  const sword = byName("Legendary Sword"), umi = byName("Umi"), ku = byName("Kuriboh");
  st().clear();
  useUi.setState({ starFor: null });
  ok(st().add("magic", sword) === null && st().magic.length === 1 && useUi.getState().starFor === null, "an equip can be laid on the MAGIC & TRAP row, no star asked");
  ok(typeof st().add("magic", ku) === "string" && st().magic.length === 1, "monsters are rejected on the MAGIC & TRAP row");
  ok(typeof st().add("field", umi) === "string" && st().field.length === 0, "magic cards are still rejected on the monster FIELD");
  st().add("hand", umi);
  ok(st().move(st().hand[0].uid, "magic") === null && st().hand.length === 0 && st().magic.length === 2, "a magic card moves from the hand to the row");
  ok(st().move(st().magic[0].uid, "hand") === null && st().hand[0].cardId === sword && st().magic.length === 1, "and back to the hand");
  ok(typeof st().move(st().hand[0].uid, "field") === "string" && st().hand.length === 1, "moving an equip to the monster FIELD is refused");
  st().clear("magic");
  for (let i = 0; i < 5; i++) st().add("magic", umi);
  ok(typeof st().add("magic", sword) === "string" && st().magic.length === 5, "the row holds 5 cards with the game limits on");
  st().clear();
  ok(st().magic.length === 0, "clearing the board empties the row");
}

// Equips offered for fusion results and for cards already held.
{
  const dt = byName("Dragon Treasure"), sword = byName("Legendary Sword"), mega = byName("Megamorph"), td = byName("Thousand Dragon"), celtic = byName("Celtic Guardian");
  const bc = (id: number, uid: string) => ({ uid, cardId: id });
  const forTd = equipsFor(td, [bc(dt, "a"), bc(sword, "b")], [bc(mega, "c")]);
  ok(canEquip(dt, td) && !canEquip(sword, td), "disc table: Dragon Treasure fits Thousand Dragon, Legendary Sword does not");
  ok(forTd.map((e) => e.cardId).join() === [mega, dt].join() && forTd[0].zone === "magic" && forTd[1].zone === "hand", "Thousand Dragon is offered Megamorph (row) and Dragon Treasure (hand), not the sword");
  const e = equipped(td, 500, 0);
  ok(e.atk === 2900 && e.def === 2500, "Thousand Dragon + Dragon Treasure = 2900/2500");
  ok(equipsFor(celtic, [bc(sword, "a"), bc(sword, "b")], [])[0].count === 2, "two copies of an equip are counted once with x2");
  ok(equipsFor(td, [bc(dt, "a")], [], ["a"]).length === 0, "an equip spent as fusion material is not offered");
}

// Playing an equip directly or together with a fusion.
{
  const st = () => useBoard.getState();
  const celtic = byName("Celtic Guardian"), sword = byName("Legendary Sword"), treasure = byName("Dragon Treasure");
  st().clear();
  st().add("field", celtic);
  st().add("magic", sword);
  st().add("hand", treasure);
  const monster = st().field[0];
  const star = cardStars(getCard(celtic))[0];
  st().setStar(monster.uid, star);
  const equip = st().magic[0];
  ok(st().play([monster.uid], celtic, st().hand[0].uid) !== null && st().hand.length === 1 && st().field[0].equipBonus === undefined, "an incompatible equip leaves the board untouched");
  ok(st().play([monster.uid], celtic, equip.uid) === null && st().magic.length === 0 && st().field[0].uid === monster.uid && st().field[0].star === star, "equipping from the magic row consumes the card and preserves the target and its star");
  const stats = fieldStats(getCard(celtic), 0, st().field[0].equipBonus);
  ok(stats.atk === 1900 && stats.def === 1700, "equipping on the board updates ATK and DEF");
  st().undoPlay();
  ok(st().magic[0]?.uid === equip.uid && st().field[0].equipBonus === undefined, "undo restores the equip to the magic row and removes the bonus");

  st().clear();
  const time = byName("Time Wizard"), baby = byName("Baby Dragon"), thousand = byName("Thousand Dragon");
  st().add("hand", time); st().add("hand", baby); st().add("hand", treasure);
  const [first, second, handEquip] = st().hand;
  ok(st().play([first.uid, second.uid], thousand, handEquip.uid) === null && st().hand.length === 0 && st().field[0]?.cardId === thousand && st().field[0].equipBonus === 500, "fusing and equipping consumes all three cards in one play");
  st().undoPlay();
  ok(st().hand.length === 3 && st().field.length === 0, "one undo restores the fusion materials and equip to the hand");
  st().clear();
  ok(fuse(byName("Harpie Lady"), byName("Elegant Egotist")) === byName("Harpie Lady Sisters"), "an equip with a fusion recipe still produces the recipe result");
}

// Face-down enemy cards.
{
  const st = () => useBoard.getState();
  st().clear(); useUi.setState({ starFor: null });
  ok(st().addHidden() === null && st().hidden.length === 1 && useUi.getState().starFor === st().hidden[0].uid, "a face-down enemy card is added and its star is asked");
  const h = st().hidden[0].uid;
  st().setStar(h, "Nope");
  ok(st().hidden[0].star === undefined, "an invalid star is rejected on a face-down card");
  st().setStar(h, "Moon");
  ok(st().hidden[0].star === "Moon", "a face-down card accepts any of the ten stars");
  const sun = CARDS.find((c) => c.gs?.includes("Sun") && c.gs.includes("Mars"))!;
  const e = starEdges(sun.id, [], st().hidden);
  ok(e.length === 1 && e[0].star === "Sun" && e[0].vs[0].sure, "a Sun card is highlighted against a face-down card showing Moon");
  st().setStar(h, "Mercury");
  ok(starEdges(sun.id, [], st().hidden).length === 0, "and not against one showing Mercury");
  const risk = starRisks(sun.id, [], st().hidden);
  ok(risk.length === 1 && risk[0].star === "Sun" && risk[0].vs[0].star === "Mercury", "that same face-down Mercury is flagged as a risk for Sun");
  ok(starRisks(sun.id, [], st().hidden, "Mars").length === 0 && starRisks(sun.id, [], st().hidden, "Sun").length === 1, "on the field only the chosen star counts");
  for (let i = 0; i < 4; i++) st().add("enemy", byName("Kuriboh"));
  ok(typeof st().addHidden() === "string" && typeof st().add("enemy", byName("Kuriboh")) === "string", "face-down cards share the 5 enemy slots");
  const foe = CARDS.find((c) => c.gs?.includes("Mercury") && c.atk > 0)!;
  ok(st().reveal(h, foe.id) === null && st().hidden.length === 0 && st().enemy[4].cardId === foe.id && st().enemy[4].star === "Mercury", "revealing keeps the star when the monster has it");
  st().clear(); useUi.setState({ starFor: null });
}

// Using a field magic card.
{
  const st = () => useBoard.getState();
  st().clear(); st().set({ terrain: 0 });
  st().add("hand", byName("Forest")); st().add("magic", byName("Umi")); st().add("hand", byName("Legendary Sword"));
  ok(st().useTerrainCard(st().hand[0].uid) === "Forest" && st().terrain === 1 && st().hand.length === 1, "using Forest from the hand sets the terrain and spends the card");
  ok(st().useTerrainCard(st().magic[0].uid) === "Umi" && st().terrain === 5 && st().magic.length === 0, "using Umi from the row replaces the terrain");
  ok(st().useTerrainCard(st().hand[0].uid) === null && st().hand.length === 1 && st().terrain === 5, "a non-field card is not consumed");
  st().clear(); st().set({ terrain: 0 });
}

// Star advantage highlight for hand cards and fusion results.
{
  const sun = CARDS.find((c) => c.gs?.includes("Sun") && !c.gs.includes("Venus") && !c.gs.includes("Mercury") && !c.gs.includes("Moon"))!;
  const foe = CARDS.find((c) => c.gs?.includes("Moon") && c.gs.includes("Mercury"))!;
  const open = starEdges(sun.id, [{ uid: "e", cardId: foe.id }]);
  ok(open.length === 1 && open[0].star === "Sun" && open[0].vs[0].star === "Moon" && !open[0].vs[0].sure, "Sun card vs an enemy that may use Moon: possible advantage");
  ok(starEdges(sun.id, [{ uid: "e", cardId: foe.id, star: "Moon" }])[0].vs[0].sure === true, "enemy confirmed on Moon: certain advantage");
  ok(starEdges(sun.id, [{ uid: "e", cardId: foe.id, star: "Mercury" }]).length === 0, "enemy confirmed on Mercury: no highlight");
  ok(starEdges(byName("Legendary Sword"), [{ uid: "e", cardId: foe.id }]).length === 0 && starEdges(sun.id, []).length === 0, "no highlight for non-monsters or an empty enemy field");
}

// Guardian star chosen per board card, and the duel it decides.
{
  const st = () => useBoard.getState();
  const be = byName("Blue-eyes White Dragon");
  const withGs = (a: string, atk: (n: number) => boolean) => CARDS.find((c) => c.gs?.includes(a) && atk(c.atk))!;
  st().clear();
  useUi.setState({ starFor: null });
  st().add("hand", be);
  ok(useUi.getState().starFor === null, "adding to the hand does not ask for a star");
  st().add("field", be);
  const mine = st().field[0];
  ok(useUi.getState().starFor === mine.uid, "adding to the field asks for the guardian star");
  st().setStar(mine.uid, "Nope");
  ok(st().field[0].star === undefined, "a star the monster does not have is rejected");
  const [s1] = getCard(be).gs!;
  st().setStar(mine.uid, s1);
  ok(st().field[0].star === s1, "the chosen star is stored on the card");
  // An enemy 300 ATK above mine: the star advantage (+500) flips the fight, the disadvantage widens it.
  const me = withGs("Sun", (n) => n >= 1000 && n <= 2000);
  const foe = CARDS.find((c) => c.gs?.includes("Moon") && c.gs.includes("Mercury") && c.atk - me.atk > 0 && c.atk - me.atk < 500 && c.type !== me.type);
  if (foe) {
    st().clear();
    st().add("field", me.id); st().add("enemy", foe.id);
    ok(useUi.getState().starFor === st().enemy[0].uid, "adding to the enemy field asks for the star too");
    ok(duel(st().field[0], st().enemy[0], 0) === null, "no verdict until both stars are chosen");
    st().setStar(st().field[0].uid, "Sun"); st().setStar(st().enemy[0].uid, "Moon");
    const win = duel(st().field[0], st().enemy[0], 0)!;
    ok(win.bonus === 500 && win.atkVsAtk === me.atk + 500 - foe.atk && win.atkVsAtk > 0, "Sun vs Moon: +500 turns a losing ATK fight into a win (" + me.name + " vs " + foe.name + ")");
    st().setStar(st().enemy[0].uid, "Mercury");
    const lose = duel(st().field[0], st().enemy[0], 0)!;
    ok(lose.bonus === -500 && lose.atkVsAtk === me.atk - 500 - foe.atk && lose.atkVsAtk < 0, "Sun vs Mercury: -500, the same fight is lost");
    st().move(st().field[0].uid, "hand");
    ok(st().hand[0].star === undefined, "returning to the hand forgets the star");
  } else ok(false, "found a Sun vs Moon/Mercury pair for the duel test");
  st().clear();
  useUi.setState({ starFor: null });
}

// Nested card details keep a separate view for every visit.
{
  const ui = () => useUi.getState();
  const brain = byName("Ancient Brain"), skull = byName("Summoned Skull"), dragon = byName("B. Skull Dragon");
  const sword = byName("Legendary Sword");

  ui().closeDetail();
  ui().openDetail(brain);
  ui().updateDetailView(brain, { tab: "partners", limit: 240, scrollTop: 850 });
  ui().openDetail(skull);
  ui().updateDetailView(skull, { tab: "partners", scrollTop: 320 });
  ui().openDetail(dragon);
  ok(ui().detail?.id === dragon && ui().detail?.tab === "recipes" && ui().detail?.scrollTop === 0, "a linked detail starts at the default tab and scroll position");
  ui().backDetail();
  ok(ui().detail?.id === skull && ui().detail?.tab === "partners" && ui().detail?.scrollTop === 320, "back restores Summoned Skull's tab and scroll position");
  ui().backDetail();
  ok(ui().detail?.id === brain && ui().detail?.tab === "partners" && ui().detail?.scrollTop === 850 && ui().detail?.limit === 240, "back restores Ancient Brain's tab, scroll position and expanded list");
  ui().backDetail();
  ui().openDetail(brain);
  ok(ui().detail?.id === brain && ui().detailHistory.length === 0, "back at the first detail and opening the current card leave history unchanged");

  ui().openDetail(sword);
  ui().updateDetailView(sword, { tab: "equips", showIncompatible: true, scrollTop: 500 });
  ui().openDetail(brain);
  ok(ui().detail?.id === brain && ui().detail?.tab === "recipes", "revisiting a card starts a separate view");
  ui().backDetail();
  ok(ui().detail?.id === sword && ui().detail?.tab === "equips" && ui().detail?.showIncompatible === true && ui().detail?.scrollTop === 500, "back also restores the equipment compatibility filter");
  ui().closeDetail();
  ui().openDetail(dragon);
  ok(ui().detail?.tab === "recipes" && ui().detail?.limit === 40 && ui().detailHistory.length === 0, "closing the detail ends the navigation session");
  ui().closeDetail();
}

ok(new Set(CARDS.map(cardSlug)).size === CARDS.length && CARDS.every((c) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(cardSlug(c)) && cardBySlug(cardSlug(c)) === c), "every card has its own URL name");

// Translations: the three languages carry the same keys, and every tr("literal.key") used in the code exists.
{
  const es = new Set(allKeys("es"));
  for (const l of LOCALES) {
    const keys = new Set(allKeys(l));
    const missing = [...es].filter((k) => !keys.has(k)), extra = [...keys].filter((k) => !es.has(k));
    ok(missing.length === 0 && extra.length === 0, l + ".json files have the same " + es.size + " keys as Spanish" + (missing.length + extra.length ? " (missing: " + missing.slice(0, 5).join(", ") + " / extra: " + extra.slice(0, 5).join(", ") + ")" : ""));
  }
  const files: string[] = [];
  const walk = (dir: string) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) files.push(p); } };
  walk("src");
  const used = new Set<string>();
  for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/(?:\btr\(|\bk=|key: )"([a-zA-Z]+\.[\w.]+)"/g)) if (!m[1].endsWith(".")) used.add(m[1]);
  const unknown = [...used].filter((k) => !es.has(k));
  ok(unknown.length === 0, used.size + " literal translation keys used in the code all exist" + (unknown.length ? " (unknown: " + unknown.slice(0, 8).join(", ") + ")" : ""));
  useLocale.setState({ locale: "en" });
  ok(tr("header.nav.board") === "Board" && effectOf(byName("Raigeki"))!.summary !== "" && !/[áéíóúñ¿¡]/.test(effectOf(byName("Raigeki"))!.summary), "switching to English changes UI text and card effects");
  useLocale.setState({ locale: "pt" });
  ok(tr("header.nav.board") === "Tabuleiro", "and to Portuguese");
  useLocale.setState({ locale: "es" });
}

if (failed) { console.error(failed + " check(s) failed"); process.exit(1); }
console.log("all checks passed");
