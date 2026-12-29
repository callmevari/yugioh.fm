"use client";

import { useMemo, useState } from "react";
import { CARDS } from "@/lib/cards";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { STARS, STAR_CYCLES, STAR_META, cardStars, starBeats, starLosesTo, starMatchup, type Star } from "@/lib/rules";
import { Delta, StarBadge } from "../rules-ui";

const r2 = (n: number) => Math.round(n * 100) / 100;
const pos = (i: number, n: number, radius: number) => {
  const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
  return { x: r2(50 + Math.cos(a) * radius), y: r2(50 + Math.sin(a) * radius) };
};

function Ring({ cycle, mine, onPick }: { cycle: readonly Star[]; mine: Star; onPick: (s: Star) => void }) {
  const n = cycle.length;
  const beats = starBeats(mine), loses = starLosesTo(mine);
  const inCycle = cycle.includes(mine);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[340px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          {["muted", "up", "down"].map((k) => (
            <marker key={k} id={"arrow-" + k + "-" + n} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 6 3 0 6Z" fill={k === "up" ? "#9be27a" : k === "down" ? "#ff8f6b" : "rgb(255 255 255 / 0.25)"} />
            </marker>
          ))}
        </defs>
        {cycle.map((s, i) => {
          const a = pos(i, n, 36), b = pos((i + 1) % n, n, 36);
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), pad = 9.5;
          const tone = inCycle && s === mine ? "up" : inCycle && cycle[(i + 1) % n] === mine ? "down" : "muted";
          return (
            <line
              key={s}
              x1={r2(a.x + (dx / len) * pad)} y1={r2(a.y + (dy / len) * pad)}
              x2={r2(b.x - (dx / len) * pad)} y2={r2(b.y - (dy / len) * pad)}
              stroke={tone === "up" ? "#9be27a" : tone === "down" ? "#ff8f6b" : "rgb(255 255 255 / 0.16)"}
              strokeWidth={tone === "muted" ? 0.6 : 1.1}
              markerEnd={"url(#arrow-" + tone + "-" + n + ")"}
              className="transition-all duration-300"
            />
          );
        })}
      </svg>
      {cycle.map((s, i) => {
        const p = pos(i, n, 36);
        const m = STAR_META[s];
        const state = s === mine ? "mine" : inCycle && s === beats ? "beats" : inCycle && s === loses ? "loses" : "idle";
        return (
          <button
            key={s}
            onClick={() => onPick(s)}
            aria-pressed={s === mine}
            aria-label={s}
            style={{ left: p.x + "%", top: p.y + "%" }}
            className={cx(
              "absolute flex h-[19%] w-[19%] min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border bg-panel transition-all duration-200 active:scale-95",
              state === "mine" && "scale-110 border-fg/70 shadow-[0_0_30px_-6px_rgb(255_255_255/0.35)]",
              state === "beats" && "border-up/70",
              state === "loses" && "border-down/70",
              state === "idle" && cx("border-line hover:border-line-strong", inCycle && "opacity-55"),
            )}
          >
            <span className="text-xl leading-none sm:text-2xl" style={{ color: m.color }}>{m.symbol}</span>
            <span className="mt-0.5 text-[9px] font-medium text-fg/80 sm:text-[10px]">{s}</span>
          </button>
        );
      })}
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-faint">{tr("stars.cycleOf", { n })}</span>
      </div>
    </div>
  );
}

function StarRow({ label, value, onPick }: { label: string; value: Star; onPick: (s: Star) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-faint">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {STARS.map((s) => (
          <button
            key={s}
            aria-pressed={value === s}
            onClick={() => onPick(s)}
            className={cx("min-h-9 rounded-full border px-2.5 transition-all duration-150 active:scale-95", value === s ? "border-fg/50 bg-white/[0.1]" : "border-line hover:border-line-strong")}
          >
            <StarBadge star={s} size="sm" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function StarsGuide() {
  const [mine, setMine] = useState<Star>("Mars");
  const [rival, setRival] = useState<Star>("Jupiter");
  const counts = useMemo(() => {
    const m = new Map<Star, number>();
    for (const c of CARDS) for (const s of new Set(cardStars(c))) m.set(s, (m.get(s) ?? 0) + 1);
    return m;
  }, []);
  const result = starMatchup(mine, rival);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {STAR_CYCLES.map((cycle) => (
          <section key={cycle[0]} className="rounded-2xl border border-line bg-panel/60 p-4 sm:p-6">
            <Ring cycle={cycle} mine={mine} onPick={setMine} />
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-panel/60 p-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <StarBadge star={mine} size="lg" />
          <span className="inline-flex items-center gap-2 text-sm text-muted">{tr("stars.beats")} <StarBadge star={starBeats(mine)} /> <Delta value={500} /></span>
          <span className="inline-flex items-center gap-2 text-sm text-muted">{tr("stars.losesTo")} <StarBadge star={starLosesTo(mine)} /> <Delta value={-500} /></span>
          <span className="text-sm text-muted">{tr("stars.neutralWith", { n: STARS.length - 3 })}</span>
          <span className="ml-auto font-mono text-xs tnum text-faint">{tr("stars.monstersHave", { count: counts.get(mine) ?? 0 })}</span>
        </div>
        <p className="mt-3 text-xs text-faint">{tr("stars.hint")}</p>
      </section>

      <section className="rounded-2xl border border-line bg-panel/60 p-5">
        <h2 className="text-sm font-semibold">{tr("stars.matchup.title")}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <StarRow label={tr("stars.matchup.mine")} value={mine} onPick={setMine} />
          <StarRow label={tr("stars.matchup.rival")} value={rival} onPick={setRival} />
        </div>
        <div
          key={mine + rival}
          className={cx(
            "mt-5 flex animate-rise flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3",
            result > 0 ? "border-up/40 bg-up/[0.07]" : result < 0 ? "border-down/40 bg-down/[0.07]" : "border-line bg-white/[0.03]",
          )}
        >
          <StarBadge star={mine} size="lg" />
          <span className="text-faint">{tr("stars.matchup.vs")}</span>
          <StarBadge star={rival} size="lg" />
          <span className="ml-auto text-sm font-medium">
            {tr(result > 0 ? "stars.matchup.win" : result < 0 ? "stars.matchup.lose" : mine === rival ? "stars.matchup.same" : "stars.matchup.neutral")}
          </span>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-3">
        {["cycles", "bonus", "two"].map((note) => (
          <article key={note} className="rounded-xl border border-line bg-panel/60 p-4">
            <h3 className="text-[13px] font-semibold">{tr("stars.notes." + note + ".title")}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{tr("stars.notes." + note + ".text")}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
