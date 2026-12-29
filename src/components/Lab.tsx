"use client";

import { useMemo, useState } from "react";
import { getCard, isMonster, searchCards } from "@/lib/cards";
import { FUSION_COUNT, canEquip, fuse, partnersOf } from "@/lib/fusions";
import { equipBonus, fieldStats } from "@/lib/rules";
import { tr, useLocale } from "@/i18n";
import { cx } from "@/lib/hooks";
import { useUi } from "@/lib/store";
import { CardFace, CardLine } from "./CardFace";
import { Button, Empty, Segmented, rich } from "./ui";

function Slot({ id, label, onPick, onClear }: { id: number | null; label: string; onPick: () => void; onClear: () => void }) {
  return (
    <div className="w-[30%] max-w-[190px]">
      <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">{label}</p>
      {id === null ? (
        <button
          onClick={onPick}
          className="grid aspect-[5/7] w-full place-items-center rounded-xl border border-dashed border-line-strong text-muted transition-all duration-200 hover:bg-white/[0.04] hover:text-fg"
        >
          <span className="text-xs font-medium">{tr("lab.pickCard")}</span>
        </button>
      ) : (
        <div className="group relative animate-pop">
          <button onClick={onPick} className="block w-full rounded-xl transition-transform duration-200 hover:-translate-y-1" title={tr("lab.changeCard")}>
            <CardFace card={getCard(id)} />
          </button>
          <button
            onClick={onClear}
            aria-label={tr("lab.remove")}
            className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full border border-line-strong bg-raised text-muted opacity-0 transition-opacity hover:text-fg group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export function Lab() {
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [sort, setSort] = useState<"atk" | "def">("atk");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(50);
  const openPicker = useUi((s) => s.openPicker);
  const openDetail = useUi((s) => s.openDetail);

  let resultId: number | undefined;
  let bonus = 0;
  if (a !== null && b !== null) {
    resultId = fuse(a, b);
    if (resultId === undefined && canEquip(a, b)) {
      resultId = b;
      bonus = equipBonus(a);
    } else if (resultId === undefined && canEquip(b, a)) {
      resultId = a;
      bonus = equipBonus(b);
    }
  }
  const result = resultId !== undefined ? getCard(resultId) : null;
  const stats = result ? fieldStats(result, 0, bonus) : undefined;
  const focus = a ?? b;

  const partners = useMemo(() => {
    if (focus === null) return [];
    const other = sort === "atk" ? "def" : "atk";
    const rows = partnersOf(focus).map((p) => ({ partner: getCard(p.partner), result: getCard(p.result) }));
    const allowed = q.trim() ? new Set(searchCards(q).map((c) => c.id)) : null;
    return rows
      .filter((r) => !allowed || allowed.has(r.partner.id) || allowed.has(r.result.id))
      .sort((x, y) => y.result[sort] - x.result[sort] || y.result[other] - x.result[other] || x.partner.atk - y.partner.atk);
  }, [focus, sort, q]);

  const pick = (which: "a" | "b") =>
    openPicker({
      title: tr(which === "a" ? "lab.first" : "lab.second"),
      onPick: (id) => { (which === "a" ? setA : setB)(id); setLimit(50); },
    });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">{tr("lab.title")}</h1>
      <p className="mt-1 text-sm text-muted">
        {tr("lab.subtitle", { count: FUSION_COUNT.toLocaleString(useLocale.getState().locale) })}
      </p>

      <div className="mt-6 rounded-2xl border border-line bg-panel/60 p-5 sm:p-8">
        <div className="flex items-center justify-center gap-2 sm:gap-5">
          <Slot id={a} label={tr("lab.cardA")} onPick={() => pick("a")} onClear={() => setA(null)} />
          <span className="mt-6 text-xl text-faint">+</span>
          <Slot id={b} label={tr("lab.cardB")} onPick={() => pick("b")} onClear={() => setB(null)} />
          <span className="mt-6 text-xl text-faint">=</span>
          <div className="w-[30%] max-w-[190px]">
            <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">{tr("lab.result")}</p>
            {result ? (
              <button key={result.id} onClick={() => openDetail(result.id)} className="block w-full animate-pop rounded-xl shadow-[0_0_60px_-12px_rgb(240_200_105/0.45)] ring-1 ring-gold/60 transition-transform duration-200 hover:-translate-y-1">
                <CardFace card={result} stats={stats} />
              </button>
            ) : (
              <div className={cx("grid aspect-[5/7] w-full place-items-center rounded-xl border border-line px-3 text-center text-xs", a !== null && b !== null ? "text-fg/80" : "text-faint")}>
                {a !== null && b !== null ? tr("lab.noFusion") : "—"}
              </div>
            )}
          </div>
        </div>
        {result && stats && isMonster(result) && (
          <p className="mt-6 animate-rise text-center font-mono text-sm tnum">
            <span className="font-sans font-medium text-fg">{result.name}</span>
            <span className="text-faint">  ·  ATK </span><span className="font-semibold text-gold">{stats.atk}</span>
            <span className="text-faint">  DEF </span><span className="font-semibold">{stats.def}</span>
            {bonus > 0 && <span className="ml-2 text-up">{tr("equips.applied", { bonus })}</span>}
          </p>
        )}
        {(a !== null || b !== null) && (
          <div className="mt-5 flex justify-center gap-2">
            <Button onClick={() => { setA(b); setB(a); }} disabled={a === null && b === null}>{tr("lab.swap")}</Button>
            <Button onClick={() => { setA(null); setB(null); setQ(""); }}>{tr("lab.reset")}</Button>
          </div>
        )}
      </div>

      {focus !== null && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">
              {rich(tr("lab.fusesWith"), { card: <span className="text-hand">{getCard(focus).name}</span> })}
              <span className="ml-2 font-mono text-xs font-normal tnum text-muted">{partners.length}</span>
            </h2>
            <div className="flex items-center gap-2">
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setLimit(50); }}
                placeholder={tr("lab.filter")}
                aria-label={tr("lab.filterAria")}
                className="h-8 w-36 rounded-lg border border-line bg-white/[0.03] px-2.5 text-xs outline-none placeholder:text-faint focus:border-hand/60"
              />
              <Segmented label={tr("ui.sortBy")} value={sort} onChange={setSort} options={[{ value: "atk", label: "ATK ↓" }, { value: "def", label: "DEF ↓" }]} />
            </div>
          </div>
          {partners.length === 0 ? (
            <div className="mt-3"><Empty title={tr("lab.emptyTitle")}>{tr(q ? "lab.emptyFiltered" : "lab.emptyNone")}</Empty></div>
          ) : (
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel/60">
              {partners.slice(0, limit).map((r) => {
                const active = (a === focus ? b : a) === r.partner.id;
                return (
                  <li key={r.partner.id}>
                    <button
                      onClick={() => (a === focus ? setB : setA)(r.partner.id)}
                      className={cx("flex w-full items-center gap-3 px-3 py-2 transition-colors hover:bg-white/[0.04]", active && "bg-hand/[0.08]")}
                    >
                      <CardLine card={r.partner} />
                      <span className="shrink-0 text-faint">→</span>
                      <CardLine card={r.result} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {partners.length > limit && (
            <div className="mt-3 text-center">
              <Button variant="outline" onClick={() => setLimit((l) => l + 150)}>{tr("ui.showMore", { n: partners.length - limit })}</Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
