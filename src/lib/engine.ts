import { getCard } from "./cards";
import { fuse } from "./fusions";
import type { BoardCard, Zone } from "./types";

export interface Material extends BoardCard {
  zone: Zone;
}

export type ComboKind = "hand" | "mixed";

export interface Combo {
  key: string;
  /** Materials in the order they are fused. */
  materials: Material[];
  /** Result of each step; steps[i] is the product after materials[i + 1] is added. */
  steps: number[];
  result: number;
  kind: ComboKind;
}

/** Max cards that can be chained from the hand in a single play. */
export const MAX_HAND_CHAIN = 5;

export interface EngineOptions {
  /** Allow multi-step chains (A + B = X, X + C = Y …). */
  chains: boolean;
}

/**
 * Enumerates every fusion available on the board, following the original rules:
 *  - Hand: cards are fused in the chosen order; each product fuses with the next card.
 *  - Hand -> Field: a field monster is the first material, hand cards are stacked onto it.
 *  - Two monsters already on the field never fuse with each other: the game only fuses cards played from the hand.
 * Only chains where every step succeeds are reported.
 */
export function findCombos(hand: BoardCard[], field: BoardCard[], opts: EngineOptions): Combo[] {
  const out = new Map<string, Combo>();
  const H: Material[] = hand.map((c) => ({ ...c, zone: "hand" }));
  const F: Material[] = field.map((c) => ({ ...c, zone: "field" }));
  const used = new Array<boolean>(H.length).fill(false);

  const emit = (materials: Material[], steps: number[], kind: ComboKind) => {
    const result = steps[steps.length - 1];
    const sig = materials.map((m) => (m.zone === "hand" ? "h" : "f") + m.cardId).sort().join(".");
    const key = sig + ">" + result;
    if (!out.has(key)) out.set(key, { key, materials: [...materials], steps: [...steps], result, kind });
  };

  const extend = (materials: Material[], steps: number[], current: number, handUsed: number, kind: ComboKind) => {
    const limit = opts.chains ? MAX_HAND_CHAIN : kind === "mixed" ? 1 : 2;
    if (handUsed >= limit) return;
    for (let i = 0; i < H.length; i++) {
      if (used[i]) continue;
      const r = fuse(current, H[i].cardId);
      if (r === undefined) continue;
      used[i] = true;
      materials.push(H[i]);
      steps.push(r);
      emit(materials, steps, kind);
      extend(materials, steps, r, handUsed + 1, kind);
      steps.pop();
      materials.pop();
      used[i] = false;
    }
  };

  for (let i = 0; i < H.length; i++) {
    used[i] = true;
    extend([H[i]], [], H[i].cardId, 1, "hand");
    used[i] = false;
  }
  for (const f of F) extend([f], [], f.cardId, 0, "mixed");
  return [...out.values()];
}

export type ComboSort = "atk" | "def";

/** Strongest result first; ties broken by the other stat, then by cheapest play. */
export function sortCombos(list: Combo[], by: ComboSort): Combo[] {
  const other = by === "atk" ? "def" : "atk";
  return [...list].sort((x, y) => {
    const a = getCard(x.result), b = getCard(y.result);
    return (
      b[by] - a[by] ||
      b[other] - a[other] ||
      x.materials.length - y.materials.length ||
      a.id - b.id
    );
  });
}

/** Keeps only the cheapest way of reaching each distinct result. */
export function bestPerResult(sorted: Combo[]): Combo[] {
  const seen = new Set<number>();
  return sorted.filter((c) => (seen.has(c.result) ? false : (seen.add(c.result), true)));
}
