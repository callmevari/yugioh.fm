export type Zone = "hand" | "field";
/** Zones of the board. The enemy field only feeds the analysis panels, never fusions. */
export type BoardZone = Zone | "enemy" | "magic";
/** Zones a card of mine can be moved to. "magic" is the row below the monsters, for non-monster cards. */
export type OwnZone = Zone | "magic";

export interface Card {
  id: number;
  name: string;
  /** Monster type (Dragon, Warrior…) or Magic / Trap / Equip / Ritual. */
  type: string;
  attr: string | null;
  level: number;
  atk: number;
  def: number;
  gs: [string, string] | null;
  pw: string | null;
  cost: number;
}

export interface BoardCard {
  uid: string;
  cardId: number;
  equipBonus?: number;
  /** Guardian star chosen when the monster was put on a field (FIELD or ENEMY FIELD). */
  star?: string;
}

/** An enemy card lying face down: the monster is unknown, only its guardian star may be known. */
export interface HiddenCard {
  uid: string;
  star?: string;
}

export type SortKey = "atk" | "def" | "name" | "id";
