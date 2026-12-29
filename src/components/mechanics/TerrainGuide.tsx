"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CARDS, MONSTER_TYPES } from "@/lib/cards";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { TERRAINS, terrainDeltaForType } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import { useHydrated } from "@/lib/hooks";
import { Delta, TerrainIcon } from "../rules-ui";

export function TerrainGuide() {
  const hydrated = useHydrated();
  const stored = useBoard((s) => s.terrain);
  const active = hydrated ? stored : 0;
  const set = useBoard((s) => s.set);
  const openDetail = useUi((s) => s.openDetail);
  const notify = useUi((s) => s.notify);
  const totals = useMemo(() => new Map(MONSTER_TYPES.map((t) => [t, CARDS.filter((c) => c.type === t).length])), []);
  const pick = (id: number) => {
    const next = active === id ? 0 : id;
    set({ terrain: next });
    notify(next ? tr("terrainGuide.notify.set", { name: TERRAINS[next - 1].name }) : tr("terrainGuide.notify.normal"));
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TERRAINS.map((t) => (
          <article
            key={t.id}
            style={{ "--t": t.color } as React.CSSProperties}
            className={cx("rounded-2xl border p-4 transition-colors duration-200", active === t.id ? "border-[color:var(--t)] bg-[color-mix(in_oklab,var(--t)_9%,transparent)]" : "border-line bg-panel/60")}
          >
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--t)_18%,transparent)]" style={{ color: t.color }}><TerrainIcon id={t.id} /></span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold" style={{ color: t.color }}>{t.name}</h2>
                <p className="truncate text-[11px] text-muted">{t.es}</p>
              </div>
              <button onClick={() => pick(t.id)} className="ml-auto min-h-9 rounded-lg border border-line-strong px-2.5 text-[11px] font-medium text-fg transition-colors hover:bg-white/[0.06]">
                {active === t.id ? tr("terrainGuide.active") : tr("terrainGuide.simulate")}
              </button>
            </div>
            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex gap-2"><dt className="shrink-0"><Delta value={500} /></dt><dd className="text-fg/90">{t.up.join(" · ")}</dd></div>
              <div className="flex gap-2"><dt className="shrink-0"><Delta value={-500} /></dt><dd className={t.down.length ? "text-fg/90" : "text-faint"}>{t.down.length ? t.down.join(" · ") : tr("terrainGuide.noType")}</dd></div>
            </dl>
            <button onClick={() => openDetail(t.cardId)} className="mt-3 text-[11px] text-muted underline decoration-white/20 underline-offset-2 hover:text-fg">
              {tr("terrainGuide.fieldCard", { name: CARDS[t.cardId - 1].name })}
            </button>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-panel/60 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">{tr("terrainGuide.table.title")}</h2>
        <p className="mt-1 text-xs text-muted">{tr("terrainGuide.table.hint")}</p>
        <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-panel py-2 pr-3 text-left font-medium text-faint">{tr("terrainGuide.table.type")}</th>
                {TERRAINS.map((t) => (
                  <th key={t.id} className="px-1 py-1 font-medium">
                    <button
                      onClick={() => pick(t.id)}
                      aria-pressed={active === t.id}
                      style={{ color: t.color }}
                      className={cx("mx-auto flex min-h-9 items-center gap-1.5 rounded-lg px-2 transition-colors", active === t.id ? "bg-white/[0.1]" : "hover:bg-white/[0.05]")}
                    >
                      <TerrainIcon id={t.id} className="h-3.5 w-3.5" />
                      {t.name}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MONSTER_TYPES.map((type) => (
                <tr key={type} className="group">
                  <th className="sticky left-0 z-10 border-t border-line bg-panel py-2 pr-3 text-left font-normal text-fg/90">
                    {type} <span className="font-mono text-[10px] tnum text-faint">{totals.get(type)}</span>
                  </th>
                  {TERRAINS.map((t) => {
                    const d = terrainDeltaForType(t.id, type);
                    return (
                      <td key={t.id} className={cx("border-t border-line py-2 text-center transition-colors", active === t.id && "bg-white/[0.04]", d > 0 && "bg-up/[0.06]", d < 0 && "bg-down/[0.06]")}>
                        {d ? <Delta value={d} className="justify-center" /> : <span className="text-faint">·</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-3">
        {["shared", "perType", "replace"].map((note) => (
          <article key={note} className="rounded-xl border border-line bg-panel/60 p-4">
            <h3 className="text-[13px] font-semibold">{tr("terrainGuide.notes." + note + ".title")}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{tr("terrainGuide.notes." + note + ".text")}</p>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted">
        {tr("terrainGuide.footer.before")}<Link href="/" className="text-fg underline decoration-white/25 underline-offset-2">{tr("terrainGuide.footer.link")}</Link>{tr("terrainGuide.footer.after")}
      </p>
    </div>
  );
}
