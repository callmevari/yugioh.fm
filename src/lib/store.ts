"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { tr } from "@/i18n";
import { getCard, isMonster, isValidId } from "./cards";
import type { ComboSort } from "./engine";
import { canEquip } from "./fusions";
import { cardStars, clampStat, equipBonus, isStar, terrainByCard } from "./rules";
import type { BoardCard, BoardZone, HiddenCard, OwnZone } from "./types";

/** Original game limits: 5 cards in hand, 5 monster slots on the field. */
export const GAME_LIMIT = 5;
export const FREE_LIMIT = 20;

export type SourceFilter = "all" | "hand" | "mixed";
export type BoardPanel = "fusions" | "support" | "battle";
export const ZONE_LABEL: Record<BoardZone, string> = { hand: "HAND", field: "FIELD", enemy: "ENEMY FIELD", magic: "MAGIC & TRAP" };

interface BoardState {
  hand: BoardCard[];
  field: BoardCard[];
  /** Optional: the opponent's monsters, used by the terrain, magic and battle analysis. */
  enemy: BoardCard[];
  /** Enemy cards lying face down on the ENEMY FIELD. They share its slots. */
  hidden: HiddenCard[];
  /** Adds a face-down enemy card. Returns an error message when the ENEMY FIELD is full. */
  addHidden: () => string | null;
  /** Turns a face-down enemy card into a known monster, keeping its star when that monster has it. */
  reveal: (uid: string, cardId: number) => string | null;
  /** My magic / trap row: equips, magics, traps and rituals laid on the board (shown face up). */
  magic: BoardCard[];
  /** Active terrain: 0 normal, 1 to 6 Forest … Yami. */
  terrain: number;
  panel: BoardPanel;
  gameLimits: boolean;
  chains: boolean;
  unique: boolean;
  sort: ComboSort;
  source: SourceFilter;
  targetId: number | null;
  /** Returns an error message when the card cannot be added. */
  add: (zone: BoardZone, cardId: number) => string | null;
  remove: (uid: string) => void;
  move: (uid: string, to: OwnZone) => string | null;
  /** Sets (or clears) the guardian star chosen for a monster on FIELD or ENEMY FIELD. */
  setStar: (uid: string, star: string | null) => void;
  /** Snapshot taken before the last fusion or equip, for a one-step undo. Not persisted. */
  undo: { hand: BoardCard[]; field: BoardCard[]; magic?: BoardCard[] } | null;
  /**
   * Plays a fusion: removes its materials and puts the result on the FIELD
   * (in the slot of the field material when there was one). An optional equip is applied
   * to the result in the same play. A single matching monster can be equipped directly.
   */
  play: (materialUids: string[], resultId: number, equipUid?: string) => string | null;
  undoPlay: () => void;
  /**
   * Uses a field magic card from HAND or the MAGIC & TRAP row: the terrain changes and the card
   * leaves the board, as in the game. Returns the terrain name, or null when it is not a field card.
   */
  useTerrainCard: (uid: string) => string | null;
  clear: (zone?: BoardZone) => void;
  set: (patch: Partial<Pick<BoardState, "gameLimits" | "chains" | "unique" | "sort" | "source" | "targetId" | "terrain" | "panel">>) => void;
}

let seq = 0;
const uid = () => Date.now().toString(36) + "-" + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

const check = (s: BoardState, zone: BoardZone, cardId: number): string | null => {
  const limit = s.gameLimits ? GAME_LIMIT : FREE_LIMIT;
  if (s[zone].length + (zone === "enemy" ? s.hidden.length : 0) >= limit) return tr("store.zoneFull", { zone: ZONE_LABEL[zone], limit });
  const monster = isMonster(getCard(cardId));
  if ((zone === "field" || zone === "enemy") && !monster) return tr("store.monstersOnly", { zone: ZONE_LABEL[zone], magic: ZONE_LABEL.magic });
  if (zone === "magic" && monster) return tr("store.magicRowOnly", { magic: ZONE_LABEL.magic });
  return null;
};

const withStar = (card: BoardCard, star: unknown): BoardCard => {
  const next = { ...card };
  if (typeof star === "string" && cardStars(getCard(card.cardId)).some((s) => s === star)) next.star = star;
  else delete next.star;
  return next;
};
/** Opens the "which guardian star?" question for a monster that just reached a field. */
const askStar = (id: string) => useUi.setState({ starFor: id });

const clean = (v: unknown, keepEquipBonus = false): BoardCard[] =>
  Array.isArray(v)
    ? v.filter((c) => c && typeof c.uid === "string" && isValidId(c.cardId)).map((c) => {
        const card = withStar({ uid: c.uid, cardId: c.cardId }, c.star);
        return keepEquipBonus && Number.isSafeInteger(c.equipBonus) && c.equipBonus > 0
          ? { ...card, equipBonus: clampStat(c.equipBonus) }
          : card;
      })
    : [];

export const useBoard = create<BoardState>()(
  persist(
    (set, get) => ({
      hand: [],
      field: [],
      enemy: [],
      magic: [],
      hidden: [],
      addHidden: () => {
        const s = get();
        const limit = s.gameLimits ? GAME_LIMIT : FREE_LIMIT;
        if (s.enemy.length + s.hidden.length >= limit) return tr("store.zoneFull", { zone: ZONE_LABEL.enemy, limit });
        const card = { uid: uid() };
        set({ hidden: [...s.hidden, card] });
        askStar(card.uid);
        return null;
      },
      reveal: (id, cardId) => {
        const s = get();
        const h = s.hidden.find((c) => c.uid === id);
        if (!h) return null;
        if (!isMonster(getCard(cardId))) return tr("store.revealMonstersOnly", { zone: ZONE_LABEL.enemy });
        const card = withStar({ uid: h.uid, cardId }, h.star);
        set({ hidden: s.hidden.filter((c) => c.uid !== id), enemy: [...s.enemy, card] });
        if (!card.star) askStar(card.uid);
        return null;
      },
      terrain: 0,
      panel: "fusions",
      gameLimits: true,
      chains: true,
      unique: false,
      sort: "atk",
      source: "all",
      targetId: null,
      add: (zone, cardId) => {
        const err = check(get(), zone, cardId);
        if (err) return err;
        const card = { uid: uid(), cardId };
        set((s) => ({ ...s, [zone]: [...s[zone], card] }));
        if (zone === "field" || zone === "enemy") askStar(card.uid);
        return null;
      },
      remove: (id) =>
        set((s) => ({
          hand: s.hand.filter((c) => c.uid !== id),
          field: s.field.filter((c) => c.uid !== id),
          enemy: s.enemy.filter((c) => c.uid !== id),
          magic: s.magic.filter((c) => c.uid !== id),
          hidden: s.hidden.filter((c) => c.uid !== id),
        })),
      move: (id, to) => {
        const s = get();
        const from = (["hand", "field", "magic"] as const).find((z) => z !== to && s[z].some((c) => c.uid === id));
        if (!from) return null;
        const card = s[from].find((c) => c.uid === id)!;
        const err = check(s, to, card.cardId);
        if (err) return err;
        // The star is chosen when the monster is played, so going back to the hand forgets it.
        const moved = { uid: card.uid, cardId: card.cardId };
        set({ [from]: s[from].filter((c) => c.uid !== id), [to]: [...s[to], moved] } as Partial<BoardState>);
        // Asked a beat later so the card is seen landing on the field first.
        if (to === "field") setTimeout(() => askStar(moved.uid), 320);
        return null;
      },
      setStar: (id, star) => {
        const upd = (list: BoardCard[]) => list.map((c) => (c.uid === id ? withStar(c, star) : c));
        // A face-down card can show any of the ten stars: the monster under it is unknown.
        const updHidden = (list: HiddenCard[]) => list.map((c) => (c.uid === id ? (typeof star === "string" && isStar(star) ? { uid: c.uid, star } : { uid: c.uid }) : c));
        set((s) => ({ field: upd(s.field), enemy: upd(s.enemy), hidden: updHidden(s.hidden) }));
      },
      undo: null,
      play: (uids, resultId, equipUid) => {
        const s = get();
        const used = new Set(uids);
        if (uids.some((id) => !s.hand.some((c) => c.uid === id) && !s.field.some((c) => c.uid === id))) return tr("store.cardsGone");
        const equip = [...s.hand, ...s.magic].find((c) => c.uid === equipUid);
        if (equipUid !== undefined && (!equip || used.has(equipUid) || !canEquip(equip.cardId, resultId))) return tr("equips.unavailable");
        const slot = s.field.findIndex((c) => used.has(c.uid));
        const current = slot >= 0 && equip && used.size === 1 && s.field[slot].cardId === resultId ? s.field[slot] : undefined;
        const hand = s.hand.filter((c) => !used.has(c.uid) && c.uid !== equipUid);
        const field = s.field.filter((c) => !used.has(c.uid));
        const card: BoardCard = current ? { ...current } : { uid: uid(), cardId: resultId };
        if (equip) card.equipBonus = clampStat((card.equipBonus ?? 0) + equipBonus(equip.cardId));
        if (isMonster(getCard(resultId))) {
          const limit = s.gameLimits ? GAME_LIMIT : FREE_LIMIT;
          if (slot < 0 && field.length >= limit) return tr("store.fieldFullForFusion", { zone: ZONE_LABEL.field, limit });
          if (slot >= 0) field.splice(slot, 0, card);
          else field.push(card);
        } else {
          // Non-monster results have no monster slot: they stay available in the hand.
          hand.push(card);
        }
        const magic = s.magic.some((c) => c.uid === equipUid) ? s.magic.filter((c) => c.uid !== equipUid) : s.magic;
        const undo = { hand: s.hand, field: s.field, ...(magic !== s.magic && { magic: s.magic }) };
        set({ hand, field, magic, undo });
        // Asked once the fusion animation has landed.
        if (!current && isMonster(getCard(resultId))) setTimeout(() => {
          if (get().field.some((c) => c.uid === card.uid && !c.star)) askStar(card.uid);
        }, 640);
        return null;
      },
      undoPlay: () => {
        const u = get().undo;
        if (u) set({ ...u, undo: null });
        useUi.setState({ starFor: null });
      },
      useTerrainCard: (id) => {
        const s = get();
        const card = s.hand.find((c) => c.uid === id) ?? s.magic.find((c) => c.uid === id);
        const t = card ? terrainByCard(card.cardId) : undefined;
        if (!t) return null;
        set({ terrain: t.id, hand: s.hand.filter((c) => c.uid !== id), magic: s.magic.filter((c) => c.uid !== id) });
        return t.name;
      },
      clear: (zone) => set(zone ? ({ [zone]: [], ...(zone === "enemy" ? { hidden: [] } : {}) } as Partial<BoardState>) : { hand: [], field: [], enemy: [], magic: [], hidden: [] }),
      set: (patch) =>
        set((s) => {
          const next = { ...s, ...patch };
          if (patch.gameLimits) {
            next.hand = s.hand.slice(0, GAME_LIMIT);
            next.field = s.field.slice(0, GAME_LIMIT);
            next.enemy = s.enemy.slice(0, GAME_LIMIT);
            next.hidden = s.hidden.slice(0, Math.max(0, GAME_LIMIT - next.enemy.length));
            next.magic = s.magic.slice(0, GAME_LIMIT);
          }
          return next;
        }),
    }),
    {
      name: "fm-board-v1",
      version: 1,
      partialize: ({ hand, field, enemy, magic, hidden, terrain, panel, gameLimits, chains, unique, sort, source, targetId }) => ({
        hand, field, enemy, magic, hidden, terrain, panel, gameLimits, chains, unique, sort, source, targetId,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<BoardState>;
        return {
          ...current,
          ...p,
          hand: clean(p.hand),
          field: clean(p.field, true).filter((c) => isMonster(getCard(c.cardId))),
          enemy: clean(p.enemy).filter((c) => isMonster(getCard(c.cardId))),
          magic: clean(p.magic).filter((c) => !isMonster(getCard(c.cardId))),
          hidden: Array.isArray(p.hidden)
            ? p.hidden.filter((c) => c && typeof c.uid === "string").map((c) => (typeof c.star === "string" && isStar(c.star) ? { uid: c.uid, star: c.star } : { uid: c.uid }))
            : [],
          terrain: typeof p.terrain === "number" && p.terrain >= 0 && p.terrain <= 6 ? Math.floor(p.terrain) : 0,
          panel: p.panel === "support" || p.panel === "battle" ? p.panel : "fusions",
          // An older save may still hold the removed Field + Field filter.
          source: p.source === "hand" || p.source === "mixed" ? p.source : "all",
          targetId: isValidId(p.targetId) ? p.targetId : null,
        };
      },
    },
  ),
);

interface PickerRequest {
  title: string;
  hint?: string;
  monstersOnly?: boolean;
  /** Only equips, magics, traps and rituals. */
  supportOnly?: boolean;
  /** Keep the picker open after choosing (for adding several cards in a row). */
  keepOpen?: boolean;
  onPick: (cardId: number) => string | null | void;
}

interface DetailView {
  id: number;
  tab: "recipes" | "partners" | "equips";
  limit: number;
  showIncompatible: boolean;
  scrollTop: number;
}

interface UiState {
  picker: PickerRequest | null;
  detail: DetailView | null;
  detailHistory: DetailView[];
  highlight: string[];
  /** uid of the board card whose guardian star is being asked. */
  starFor: string | null;
  toast: { id: number; msg: string; tone: "ok" | "warn" } | null;
  openPicker: (req: PickerRequest) => void;
  closePicker: () => void;
  openDetail: (id: number) => void;
  updateDetailView: (id: number, patch: Partial<Omit<DetailView, "id">>) => void;
  backDetail: () => void;
  closeDetail: () => void;
  setHighlight: (uids: string[]) => void;
  notify: (msg: string, tone?: "ok" | "warn") => void;
}

let toastSeq = 0;
export const useUi = create<UiState>((set) => ({
  picker: null,
  detail: null,
  detailHistory: [],
  highlight: [],
  starFor: null,
  toast: null,
  openPicker: (picker) => set({ picker }),
  closePicker: () => set({ picker: null }),
  openDetail: (id) => set((s) => {
    if (!isValidId(id) || s.detail?.id === id) return s;
    return {
      detail: { id, tab: "recipes", limit: 40, showIncompatible: false, scrollTop: 0 },
      detailHistory: s.detail ? [...s.detailHistory, s.detail] : [],
    };
  }),
  updateDetailView: (id, patch) => set((s) => s.detail?.id === id ? { detail: { ...s.detail, ...patch } } : s),
  backDetail: () => set((s) => {
    const previous = s.detailHistory.at(-1);
    return previous ? { detail: previous, detailHistory: s.detailHistory.slice(0, -1) } : s;
  }),
  closeDetail: () => set({ detail: null, detailHistory: [] }),
  setHighlight: (highlight) => set({ highlight }),
  notify: (msg, tone = "ok") => set({ toast: { id: ++toastSeq, msg, tone } }),
}));
