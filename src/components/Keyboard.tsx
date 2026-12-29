"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { create } from "zustand";
import { LOCALES, tr, useLocale } from "@/i18n";
import { getCard } from "@/lib/cards";
import { TERRAINS } from "@/lib/rules";
import { useBoard, useUi, type BoardPanel } from "@/lib/store";
import type { BoardZone } from "@/lib/types";

/** Whether the shortcut help is open. The header button toggles it too. */
export const useHelp = create<{ open: boolean }>(() => ({ open: false }));

const PAGES = ["/", "/cards", "/lab", "/mechanics/stars"];
const PANELS: BoardPanel[] = ["fusions", "support", "battle"];
const ADD_ZONE: Record<string, BoardZone> = { h: "hand", f: "field", m: "magic", e: "enemy" };
const ZONE_NAME: Record<BoardZone, string> = { hand: "HAND", field: "FIELD", magic: "MAGIC & TRAP", enemy: "ENEMY FIELD" };
const NAV = "[data-nav]";
type Dir = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

const visible = (el: Element) => el.getClientRects().length > 0;
const focusOn = (el: HTMLElement | null | undefined) => {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
};
/** First match that is on screen: a page left behind by navigation can stay in the document, hidden. */
const find = (selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<HTMLElement>(selector)].find(visible) ?? null;
const later = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn));
const tileByUid = (uid: string) => find('[data-uid="' + uid + '"]');

/**
 * Moves the focus to the nearest element in the given direction, by position on screen.
 * Works for any layout (wrapping grids, the two board columns) without knowing its structure.
 */
function moveFocus(dir: Dir, scope: ParentNode, selector: string): boolean {
  const all = [...scope.querySelectorAll<HTMLElement>(selector)].filter(visible);
  if (all.length === 0) return false;
  const current = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(selector);
  if (!current || !all.includes(current)) {
    focusOn(all.find((el) => el.closest('[data-zone="hand"]')) ?? all[0]);
    return true;
  }
  const a = current.getBoundingClientRect();
  const horizontal = dir === "ArrowLeft" || dir === "ArrowRight";
  const gap = (lo1: number, hi1: number, lo2: number, hi2: number) => Math.max(0, lo2 - hi1, lo1 - hi2);
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of all) {
    if (el === current) continue;
    const b = el.getBoundingClientRect();
    const ahead =
      dir === "ArrowRight" ? b.left - a.right : dir === "ArrowLeft" ? a.left - b.right : dir === "ArrowDown" ? b.top - a.bottom : a.top - b.bottom;
    if (ahead < -2) continue;
    const aside = horizontal ? gap(a.top, a.bottom, b.top, b.bottom) : gap(a.left, a.right, b.left, b.right);
    // Staying in the same row or column matters more than raw distance.
    const score = Math.max(0, ahead) + aside * 4 + (horizontal ? Math.abs(b.top - a.top) : Math.abs(b.left - a.left)) * 0.05;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) focusOn(best);
  return true;
}

const click = (el: Element | null | undefined) => { if (el instanceof HTMLElement) el.click(); return !!el; };

/** The card that takes the focus when this one leaves the board. */
function neighbour(tile: HTMLElement): string | undefined {
  const tiles = [...document.querySelectorAll<HTMLElement>("[data-uid]")].filter(visible);
  const i = tiles.indexOf(tile);
  return (tiles[i + 1] ?? tiles[i - 1])?.dataset.uid;
}

/** Keys for the focused board card. They press the card's own buttons, so mouse and keyboard share one path. */
function tileKey(tile: HTMLElement, key: string, onTile: boolean): boolean {
  const uid = tile.dataset.uid!;
  const zone = tile.closest<HTMLElement>("[data-zone]")?.dataset.zone;
  const hiddenCard = tile.hasAttribute("data-hidden-card");
  const act = (name: string) => click(tile.querySelector('[data-act="' + name + '"]'));
  switch (key) {
    case "Enter":
      if (!onTile) return false;
      if (zone === "hand" && !hiddenCard) { act("move"); later(() => focusOn(tileByUid(uid))); } else tile.click();
      return true;
    case " ":
    case "i":
      if (key === " " && !onTile) return false;
      if (hiddenCard) tile.click();
      else useUi.getState().openDetail(Number(tile.dataset.card));
      return true;
    case "m":
      if (!act("move")) return false;
      later(() => focusOn(tileByUid(uid)));
      return true;
    case "d": return act("duplicate");
    case "s": return click(tile.querySelector("[data-star-chip]"));
    case "t": {
      const next = neighbour(tile);
      if (!click(tile.querySelector("[data-use-terrain]"))) return false;
      later(() => focusOn(next ? tileByUid(next) : null));
      return true;
    }
    case "v": return act("reveal");
    case "Delete":
    case "Backspace": {
      const nextUid = neighbour(tile);
      if (!act("remove")) return false;
      later(() => focusOn(nextUid ? tileByUid(nextUid) : null));
      return true;
    }
  }
  return false;
}

function fuseRow(row: Element | null): boolean {
  const button = row?.querySelector<HTMLElement>("[data-fuse]");
  if (!button) return false;
  const before = new Set(useBoard.getState().field.map((c) => c.uid));
  button.click();
  const made = useBoard.getState().field.find((c) => !before.has(c.uid));
  if (made) later(() => focusOn(tileByUid(made.uid)));
  return true;
}

const SHORTCUTS: { group: string; rows: { keys: string[]; key: string }[] }[] = [
  {
    group: "keys.group.general",
    rows: [
      { keys: ["?"], key: "keys.general.help" },
      { keys: ["← ↑ ↓ →"], key: "keys.general.arrows" },
      { keys: ["/"], key: "keys.general.search" },
      { keys: ["Alt", "1–4"], key: "keys.general.pages" },
      { keys: ["L"], key: "keys.general.language" },
      { keys: ["Esc"], key: "keys.general.escape" },
    ],
  },
  {
    group: "keys.group.board",
    rows: [
      { keys: ["Shift", "H / F / M / E"], key: "keys.board.add" },
      { keys: ["Shift", "X"], key: "keys.board.addHidden" },
      { keys: ["1–9"], key: "keys.board.fuse" },
      { keys: ["U"], key: "keys.board.undo" },
      { keys: ["P"], key: "keys.board.panel" },
      { keys: ["R"], key: "keys.board.terrain" },
    ],
  },
  {
    group: "keys.group.card",
    rows: [
      { keys: ["Enter"], key: "keys.card.play" },
      { keys: ["Space", "I"], key: "keys.card.info" },
      { keys: ["M"], key: "keys.card.move" },
      { keys: ["S"], key: "keys.card.star" },
      { keys: ["D"], key: "keys.card.duplicate" },
      { keys: ["T"], key: "keys.card.terrain" },
      { keys: ["V"], key: "keys.card.reveal" },
      { keys: ["Del"], key: "keys.card.remove" },
    ],
  },
  {
    group: "keys.group.star",
    rows: [
      { keys: ["1–9", "0"], key: "keys.star.pick" },
      { keys: ["← ↑ ↓ →"], key: "keys.star.move" },
      { keys: ["Del"], key: "keys.star.clear" },
      { keys: ["Esc"], key: "keys.star.later" },
    ],
  },
  {
    group: "keys.group.picker",
    rows: [
      { keys: ["↑ ↓"], key: "keys.picker.move" },
      { keys: ["Enter"], key: "keys.picker.pick" },
    ],
  },
  { group: "keys.group.detail", rows: [{ keys: ["Shift", "H / F / M / E"], key: "keys.detail.add" }] },
];

function Help() {
  const close = () => useHelp.setState({ open: false });
  return (
    <div data-key-help className="fixed inset-0 z-[80] grid animate-fade place-items-center bg-black/60 p-3 backdrop-blur-sm" onClick={close}>
      <div
        ref={(el) => { el?.focus(); }}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-label={tr("keys.title")}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86vh] w-full max-w-2xl animate-pop flex-col rounded-2xl border border-line-strong bg-raised shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-sm font-semibold">{tr("keys.title")}</h2>
          <button onClick={close} className="rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-white/[0.06] hover:text-fg">{tr("keys.close")} · esc</button>
        </div>
        <div className="grid min-h-0 gap-x-8 gap-y-5 overflow-y-auto p-5 sm:grid-cols-2">
          {SHORTCUTS.map((g) => (
            <section key={g.group}>
              <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-faint">{tr(g.group)}</h3>
              <dl className="space-y-1.5">
                {g.rows.map((r) => (
                  <div key={r.key} className="flex items-start gap-3 text-xs">
                    <dt className="flex w-[124px] shrink-0 flex-wrap gap-1">
                      {r.keys.map((k) => <kbd key={k} className="rounded border border-line-strong bg-black/40 px-1.5 py-0.5 font-mono text-[10.5px] text-fg/90">{k}</kbd>)}
                    </dt>
                    <dd className="leading-relaxed text-muted">{tr(r.key)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <p className="border-t border-line px-5 py-3 text-[11px] text-faint">{tr("keys.hint")}</p>
      </div>
    </div>
  );
}

/** Global keyboard control: spatial arrow navigation, board shortcuts, focus handling for the overlays. */
export function KeyboardLayer() {
  const router = useRouter();
  const help = useHelp((s) => s.open);
  const overlay = useUi((s) => s.picker !== null || s.detail !== null || s.starFor !== null) || help;

  // Remembers the last thing focused on the page itself: an opening window takes the focus before we can ask.
  const lastFocus = useRef<{ el: HTMLElement; uid?: string } | null>(null);
  useEffect(() => {
    const h = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (el === document.body || el.closest("[role=dialog]")) return;
      lastFocus.current = { el, uid: el.closest<HTMLElement>("[data-uid]")?.dataset.uid };
    };
    document.addEventListener("focusin", h);
    return () => document.removeEventListener("focusin", h);
  }, []);

  // The focus returns there when the last overlay closes.
  useEffect(() => {
    if (!overlay) return;
    return () => {
      const from = lastFocus.current?.el;
      const uid = lastFocus.current?.uid;
      later(() => {
        if (document.querySelector("[role=dialog]")) return;
        const active = document.activeElement;
        if (active && active !== document.body && active.isConnected) return;
        if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true });
        else if (uid) tileByUid(uid)?.focus({ preventScroll: true });
      });
    };
  }, [overlay]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const target = e.target as HTMLElement;
      const ui = useUi.getState();
      const helpOpen = useHelp.getState().open;
      const dialogs = document.querySelectorAll<HTMLElement>("[role=dialog]");
      const dialog = dialogs[dialogs.length - 1];

      // Tab stays inside the open window.
      if (e.key === "Tab" && dialog) {
        const items = [...dialog.querySelectorAll<HTMLElement>("button, [href], input, select, [tabindex]:not([tabindex='-1'])")].filter((el) => visible(el) && !(el as HTMLButtonElement).disabled);
        if (items.length === 0) return;
        const first = items[0], last = items[items.length - 1];
        const inside = dialog.contains(document.activeElement);
        if (e.shiftKey ? !inside || document.activeElement === first || document.activeElement === dialog : !inside || document.activeElement === last) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
        return;
      }

      if (e.key === "Escape" && dialog && !helpOpen) {
        e.preventDefault();
        if (ui.starFor) useUi.setState({ starFor: null });
        else if (ui.picker) ui.closePicker();
        else if (ui.detail) ui.closeDetail();
        return;
      }

      const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if (typing) {
        if (e.key === "Escape" && !dialog) target.blur();
        return;
      }
      if (helpOpen) {
        if (e.key === "Escape" || e.key === "?") { e.preventDefault(); useHelp.setState({ open: false }); }
        return;
      }
      if (e.altKey && !e.metaKey && !e.ctrlKey && /^Digit[1-4]$/.test(e.code)) {
        e.preventDefault();
        if (!dialog) router.push(PAGES[Number(e.code.slice(5)) - 1]);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const done = () => e.preventDefault();
      const arrow = key === "ArrowUp" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowRight";

      // ----- guardian star prompt
      if (ui.starFor) {
        const prompt = document.querySelector<HTMLElement>("[data-star-prompt]");
        if (!prompt) return;
        const stars = [...prompt.querySelectorAll<HTMLElement>("[data-star]")];
        if (/^[0-9]$/.test(key) && !e.shiftKey) {
          const star = stars[key === "0" ? 9 : Number(key) - 1];
          if (star) { done(); star.click(); }
        } else if (arrow) {
          done();
          if (!prompt.contains(document.activeElement) || !(document.activeElement as HTMLElement).matches("[data-star]")) focusOn(stars[0]);
          else moveFocus(key as Dir, prompt, "[data-star]");
        } else if (key === "Delete" || key === "Backspace") {
          done();
          useBoard.getState().setStar(ui.starFor, null);
          useUi.setState({ starFor: null });
        }
        return;
      }
      if (ui.picker) return;

      // ----- card sheet
      if (ui.detail) {
        if (e.shiftKey && ADD_ZONE[key]) {
          done();
          const zone = ADD_ZONE[key];
          const err = useBoard.getState().add(zone, ui.detail.id);
          ui.notify(err ?? getCard(ui.detail.id).name + " → " + ZONE_NAME[zone], err ? "warn" : "ok");
        }
        return;
      }

      // ----- everywhere
      if (key === "?") { done(); useHelp.setState({ open: true }); return; }
      if (key === "l" && !e.shiftKey) {
        done();
        const { locale, setLocale } = useLocale.getState();
        setLocale(LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]);
        return;
      }
      if (key === "/") {
        done();
        if (!click(find('[data-kb="add-hand"]'))) find("main input")?.focus();
        return;
      }
      if (arrow && !e.shiftKey) {
        if (moveFocus(key as Dir, document, NAV)) done();
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      const tile = active?.closest<HTMLElement>("[data-uid]");
      if (tile && tileKey(tile, e.shiftKey ? "" : key, active === tile)) { done(); return; }
      const row = active?.closest("[data-combo]");
      if (row && key === "Enter" && active === row) { if (fuseRow(row)) done(); return; }
      const explorerCard = key === " " && active?.matches(NAV);
      if (explorerCard) return;

      // ----- board
      const board = find("[data-board]");
      if (!board) return;
      const state = useBoard.getState();
      if (e.shiftKey) {
        if (ADD_ZONE[key]) { done(); click(board.querySelector('[data-kb="add-' + ADD_ZONE[key] + '"]')); }
        else if (key === "x") { done(); click(board.querySelector('[data-kb="add-hidden"]')); }
        else if (key === "r") { done(); const ids = [0, ...TERRAINS.map((t) => t.id)]; state.set({ terrain: ids[(ids.indexOf(state.terrain) + ids.length - 1) % ids.length] }); }
        else if (key === "p") { done(); state.set({ panel: PANELS[(PANELS.indexOf(state.panel) + PANELS.length - 1) % PANELS.length] }); }
        return;
      }
      if (/^[1-9]$/.test(key)) {
        if (state.panel !== "fusions") state.set({ panel: "fusions" });
        else if (fuseRow(board.querySelector('[data-combo-rank="' + key + '"]'))) done();
      } else if (key === "u") {
        if (state.undo) {
          done();
          state.undoPlay();
          later(() => { if (!document.activeElement || document.activeElement === document.body) focusOn(find('[data-zone="hand"] [data-uid]')); });
        }
      } else if (key === "p") {
        done();
        state.set({ panel: PANELS[(PANELS.indexOf(state.panel) + 1) % PANELS.length] });
      } else if (key === "r") {
        done();
        const ids = [0, ...TERRAINS.map((t) => t.id)];
        state.set({ terrain: ids[(ids.indexOf(state.terrain) + 1) % ids.length] });
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [router]);

  return help ? <Help /> : null;
}
