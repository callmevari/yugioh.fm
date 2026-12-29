import raw from "@/data/cards.json";
import type { Card, SortKey } from "./types";

export const CARDS = raw as unknown as Card[];
export const CARD_COUNT = CARDS.length;

export const getCard = (id: number): Card => CARDS[id - 1];
export const isValidId = (id: unknown): id is number =>
  typeof id === "number" && Number.isInteger(id) && id >= 1 && id <= CARD_COUNT;
export const isMonster = (c: Card) => c.level > 0;

export const NON_MONSTER_TYPES = ["Magic", "Trap", "Equip", "Ritual"] as const;
export const MONSTER_TYPES = [...new Set(CARDS.filter(isMonster).map((c) => c.type))].sort();
export const ATTRIBUTES = ["Light", "Dark", "Earth", "Water", "Fire", "Wind"] as const;

const COLORS: Record<string, string> = {
  Light: "#f0cf6a",
  Dark: "#a48cf6",
  Earth: "#c8a27c",
  Water: "#5ea9f6",
  Fire: "#f57f6c",
  Wind: "#5fd8ae",
  Magic: "#4fd0c6",
  Trap: "#ee80b6",
  Equip: "#f0a45c",
  Ritual: "#8c9dfa",
};
export const cardColor = (c: Card) => COLORS[c.attr ?? c.type] ?? "#9aa0aa";
export const attrColor = (key: string) => COLORS[key] ?? "#9aa0aa";

export const pad3 = (id: number) => String(id).padStart(3, "0");

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const INDEX = CARDS.map((c) => norm(c.name));

/** Case/punctuation-insensitive search by name, #id or password. */
export function searchCards(query: string, pool: Card[] = CARDS): Card[] {
  const raw = query.trim();
  if (!raw) return pool;
  const idMatch = raw.match(/^#?(\d{1,3})$/);
  const q = norm(raw);
  const words = q.split(" ").filter(Boolean);
  return pool.filter((c) => {
    if (idMatch && c.id === Number(idMatch[1])) return true;
    if (c.pw && raw.length >= 4 && c.pw.startsWith(raw)) return true;
    if (!words.length) return false;
    const n = INDEX[c.id - 1];
    return words.every((w) => n.includes(w));
  });
}

/** Moves exact name matches, then prefix matches, to the top while keeping the given order. */
export function rankByQuery(list: Card[], query: string): Card[] {
  const q = norm(query);
  if (!q) return list;
  const rank = (c: Card) => {
    const n = INDEX[c.id - 1];
    return n === q ? 0 : n.startsWith(q) ? 1 : 2;
  };
  return list
    .map((c, i) => ({ c, i, r: rank(c) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.c);
}

/** Strongest first by default. Non-monsters always sink below monsters for ATK/DEF. */
export function sortCards(list: Card[], key: SortKey, dir: "asc" | "desc"): Card[] {
  const m = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    if (key === "name") return m * a.name.localeCompare(b.name);
    if (key === "id") return m * (a.id - b.id);
    const am = isMonster(a), bm = isMonster(b);
    if (am !== bm) return am ? -1 : 1;
    const [p, s] = key === "atk" ? (["atk", "def"] as const) : (["def", "atk"] as const);
    return m * (a[p] - b[p]) || m * (a[s] - b[s]) || a.id - b.id;
  });
}

/** URL name of a card: "Blue-eyes White Dragon" -> "blue-eyes-white-dragon". Unique across the 722 cards (checked by verify). */
export const cardSlug = (c: Card) => c.name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const BY_SLUG = new Map(CARDS.map((c) => [cardSlug(c), c]));
export const cardBySlug = (slug: string): Card | undefined => BY_SLUG.get(slug);
/** Address of the card's own page. */
export const cardPath = (c: Card) => "/cards/" + cardSlug(c) + "/";
