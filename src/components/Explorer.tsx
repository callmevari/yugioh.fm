"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ATTRIBUTES, CARDS, CARD_COUNT, MONSTER_TYPES, NON_MONSTER_TYPES, attrColor, isMonster, searchCards, sortCards } from "@/lib/cards";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { STARS } from "@/lib/rules";
import { useUi } from "@/lib/store";
import type { SortKey } from "@/lib/types";
import { CardFace } from "./CardFace";
import { Button, Empty, Segmented } from "./ui";

const PAGE = 96;

interface Filters {
  q: string;
  kind: "all" | "monster" | (typeof NON_MONSTER_TYPES)[number];
  mtype: string;
  attr: string;
  star: string;
  sort: SortKey;
  dir: "asc" | "desc";
  limit: number;
}

const INITIAL: Filters = { q: "", kind: "all", mtype: "", attr: "", star: "", sort: "atk", dir: "desc", limit: PAGE };

const selectCls =
  "h-8 rounded-lg border border-line bg-white/[0.03] px-2.5 text-xs text-fg outline-none transition-colors hover:border-line-strong focus:border-hand/60";

export function Explorer() {
  const [f, setF] = useState(INITIAL);
  const openDetail = useUi((s) => s.openDetail);
  const sentinel = useRef<HTMLDivElement>(null);
  const update = (patch: Partial<Filters>) => setF((p) => ({ ...p, limit: PAGE, ...patch }));

  const list = useMemo(() => {
    let pool = CARDS;
    if (f.kind === "monster") pool = pool.filter(isMonster);
    else if (f.kind !== "all") pool = pool.filter((c) => c.type === f.kind);
    if (f.mtype) pool = pool.filter((c) => c.type === f.mtype);
    if (f.attr) pool = pool.filter((c) => c.attr === f.attr);
    if (f.star) pool = pool.filter((c) => c.gs?.includes(f.star));
    return sortCards(searchCards(f.q, pool), f.sort, f.dir);
  }, [f.q, f.kind, f.mtype, f.attr, f.star, f.sort, f.dir]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries[0].isIntersecting && setF((p) => ({ ...p, limit: p.limit + PAGE })),
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [list]);

  const setSort = (sort: SortKey) => update({ sort, dir: sort === "name" || sort === "id" ? "asc" : "desc" });
  const dirty = f.q || f.kind !== "all" || f.mtype || f.attr || f.star;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{tr("explorer.title")}</h1>
          <p className="mt-1 text-sm text-muted">
            {tr("explorer.subtitle", { count: CARD_COUNT })}
          </p>
        </div>
        <span className="font-mono text-xs tnum text-muted">{tr("explorer.results", { n: list.length })}</span>
      </div>

      <div className="sticky top-14 z-20 -mx-4 mt-5 border-y border-line bg-bg/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-8 min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-line bg-white/[0.03] px-2.5 transition-colors focus-within:border-hand/60 hover:border-line-strong">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0 text-muted" aria-hidden>
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              value={f.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder={tr("ui.searchPlaceholder")}
              aria-label={tr("explorer.searchAria")}
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint"
            />
          </label>
          <select aria-label={tr("explorer.category")} className={selectCls} value={f.kind} onChange={(e) => update({ kind: e.target.value as Filters["kind"], mtype: "", attr: e.target.value === "all" || e.target.value === "monster" ? f.attr : "" })}>
            <option value="all">{tr("explorer.allCards")}</option>
            <option value="monster">{tr("explorer.monsters")}</option>
            {NON_MONSTER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label={tr("explorer.monsterType")} className={selectCls} value={f.mtype} onChange={(e) => update({ mtype: e.target.value, kind: e.target.value ? "monster" : f.kind })}>
            <option value="">{tr("explorer.anyType")}</option>
            {MONSTER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label={tr("explorer.star")} className={selectCls} value={f.star} onChange={(e) => update({ star: e.target.value })}>
            <option value="">{tr("explorer.anyStar")}</option>
            {STARS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <div className="ml-auto flex items-center gap-2">
            <Segmented
              label={tr("ui.sortBy")}
              value={f.sort}
              onChange={setSort}
              options={[{ value: "atk", label: "ATK" }, { value: "def", label: "DEF" }, { value: "name", label: tr("explorer.sortName") }, { value: "id", label: "#" }]}
            />
            <Button
              variant="outline"
              className="!h-8 !px-2.5"
              title={tr(f.dir === "desc" ? "explorer.descending" : "explorer.ascending")}
              onClick={() => update({ dir: f.dir === "desc" ? "asc" : "desc" })}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={cx("transition-transform duration-200", f.dir === "asc" && "rotate-180")} aria-hidden>
                <path d="M6 2v8m0 0L2.5 6.5M6 10l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Button>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {ATTRIBUTES.map((a) => {
            const on = f.attr === a;
            return (
              <button
                key={a}
                aria-pressed={on}
                onClick={() => update({ attr: on ? "" : a, kind: on || f.kind === "monster" ? f.kind : "monster" })}
                className={cx(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-150",
                  on ? "border-line-strong bg-white/[0.1] text-fg" : "border-line text-muted hover:text-fg",
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: attrColor(a) }} />
                {a}
              </button>
            );
          })}
          {dirty && <Button onClick={() => setF({ ...INITIAL, sort: f.sort, dir: f.dir })}>{tr("explorer.clear")}</Button>}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-8"><Empty title={tr("explorer.emptyTitle")}>{tr("explorer.emptyBody")}</Empty></div>
      ) : (
        <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(136px,1fr))]">
          {list.slice(0, f.limit).map((c) => (
            <button
              key={c.id}
              data-nav
              onClick={() => openDetail(c.id)}
              className="scroll-mt-44 rounded-xl text-left transition-transform duration-200 hover:-translate-y-1 [content-visibility:auto] [contain-intrinsic-size:136px_190px]"
            >
              <CardFace card={c} />
            </button>
          ))}
        </div>
      )}
      {list.length > f.limit && <div ref={sentinel} className="h-10" />}
    </div>
  );
}
