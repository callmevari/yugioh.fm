"use client";

import { tr } from "@/i18n";
import { getCard } from "@/lib/cards";
import { cx } from "@/lib/hooks";
import { duel } from "@/lib/analysis";
import { cardStars as stars, chosenStar, fieldStats, isStar, starMatchup, type Star } from "@/lib/rules";
import { useBoard, useUi } from "@/lib/store";
import { Hint, StarBadge } from "../rules-ui";
import { Empty } from "../ui";

function Cell({ v }: { v: number }) {
  return (
    <span className={cx("grid h-6 min-w-[44px] place-items-center rounded font-mono text-[10.5px] font-semibold tnum", v > 0 ? "bg-up/15 text-up" : v < 0 ? "bg-down/15 text-down" : "bg-white/[0.05] text-faint")}>
      {v > 0 ? "+500" : v < 0 ? "−500" : "0"}
    </span>
  );
}

function Outcome({ label, margin, win, lose, tie }: { label: string; margin: number; win: string; lose: string; tie: string }) {
  return (
    <div className={cx("rounded-lg border px-2 py-1.5", margin > 0 ? "border-up/30 bg-up/[0.08]" : margin < 0 ? "border-down/30 bg-down/[0.08]" : "border-line bg-white/[0.03]")}>
      <div className="text-[9.5px] uppercase tracking-wider text-faint">{label}</div>
      <div className={cx("mt-0.5 text-xs font-semibold", margin > 0 ? "text-up" : margin < 0 ? "text-down" : "text-fg/80")}>{margin > 0 ? win : margin < 0 ? lose : tie}</div>
      <div className="font-mono text-[10.5px] tnum text-muted">{(margin > 0 ? "+" : "") + margin}</div>
    </div>
  );
}

function PickStar({ uid, label }: { uid: string; label: string }) {
  return (
    <button onClick={() => useUi.setState({ starFor: uid })} className="rounded-md border border-gold/40 bg-gold/10 px-2 py-1 text-[11px] font-medium text-gold transition-colors hover:bg-gold hover:text-bg">
      {label}
    </button>
  );
}

/** My field against the enemy field: stats on the active terrain plus the guardian-star grid. */
export function BattlePanel() {
  const field = useBoard((s) => s.field);
  const enemy = useBoard((s) => s.enemy);
  const hidden = useBoard((s) => s.hidden);
  const terrain = useBoard((s) => s.terrain);
  const openDetail = useUi((s) => s.openDetail);
  const setHighlight = useUi((s) => s.setHighlight);

  if (!field.length || !(enemy.length + hidden.length)) {
    return (
      <Empty title={tr("battle.empty.title")}>
        {tr("battle.empty.body")}
      </Empty>
    );
  }

  return (
    <div className="space-y-2">
      <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-muted">
        <Hint href="/mechanics/stars" text={tr("battle.hint")} />
        <span>{tr("battle.intro")}</span>
      </p>
      {enemy.map((e) => {
        const ec = getCard(e.cardId);
        const es = fieldStats(ec, terrain);
        const eChosen = chosenStar(e);
        const eStars = eChosen ? [eChosen] : stars(ec);
        return (
          <section key={e.uid} className="animate-rise rounded-xl border border-line bg-panel p-3" onMouseEnter={() => setHighlight([e.uid])} onMouseLeave={() => setHighlight([])}>
            <button onClick={() => openDetail(ec.id)} className="flex w-full items-center gap-2 text-left">
              <span className="rounded bg-enemy/20 px-1 text-[9px] font-bold uppercase tracking-wider text-enemy">Enemy</span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{ec.name}</span>
              <span className="shrink-0 font-mono text-[11.5px] tnum">
                <span className={es.delta > 0 ? "text-up" : es.delta < 0 ? "text-down" : "text-gold"}>{es.atk}</span>
                <span className="text-faint"> / </span>
                <span className="text-fg/80">{es.def}</span>
              </span>
            </button>
            <ul className="mt-2.5 space-y-2.5 border-t border-line pt-2.5">
              {field.map((m) => {
                const mc = getCard(m.cardId);
                const ms = fieldStats(mc, terrain, m.equipBonus);
                const mChosen = chosenStar(m);
                const mStars = mChosen ? [mChosen] : stars(mc);
                const d = duel(m, e, terrain);
                const vsAtk = ms.atk - es.atk, vsDef = ms.atk - es.def;
                const score = (s: Star) => eStars.reduce((n, t) => n + starMatchup(s, t), 0);
                const best = mStars.length === 2 && score(mStars[0]) !== score(mStars[1]) ? (score(mStars[0]) > score(mStars[1]) ? mStars[0] : mStars[1]) : null;
                return (
                  <li key={m.uid} onMouseEnter={() => setHighlight([m.uid, e.uid])} onMouseLeave={() => setHighlight([e.uid])}>
                    <button onClick={() => openDetail(mc.id)} className="flex w-full items-center gap-2 text-left">
                      <span className="rounded bg-field/20 px-1 text-[9px] font-bold uppercase tracking-wider text-field">Field</span>
                      <span className="min-w-0 flex-1 truncate text-xs text-fg/90">{mc.name}</span>
                      <span className="shrink-0 font-mono text-[11px] tnum text-muted">{"ATK " + ms.atk}</span>
                    </button>
                    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 pl-1 font-mono text-[10.5px] tnum text-muted">
                      <span>{tr("battle.vsAtk")} <span className={vsAtk > 0 ? "text-up" : vsAtk < 0 ? "text-down" : "text-fg/80"}>{(vsAtk > 0 ? "+" : "") + vsAtk}</span></span>
                      <span>{tr("battle.vsDef")} <span className={vsDef > 0 ? "text-up" : vsDef < 0 ? "text-down" : "text-fg/80"}>{(vsDef > 0 ? "+" : "") + vsDef}</span></span>
                    </p>
                    {d ? (
                      <div data-duel className="mt-2 pl-1">
                        <p className="mb-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted">
                          <StarBadge star={mChosen!} size="sm" />
                          <span className="text-faint">vs</span>
                          <StarBadge star={eChosen!} size="sm" />
                          <span className={cx("rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tnum", d.bonus > 0 ? "bg-up/15 text-up" : d.bonus < 0 ? "bg-down/15 text-down" : "bg-white/[0.05] text-faint")}>
                            {d.bonus > 0 ? tr("battle.bonus.you") : d.bonus < 0 ? tr("battle.bonus.rival") : tr("battle.bonus.none")}
                          </span>
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          <Outcome label={tr("battle.outcome.atkVsAtk")} margin={d.atkVsAtk} win={tr("battle.outcome.win")} lose={tr("battle.outcome.lose")} tie={tr("battle.outcome.tie")} />
                          <Outcome label={tr("battle.outcome.attackDef")} margin={d.atkVsDef} win={tr("battle.outcome.destroy")} lose={tr("battle.outcome.blocked")} tie={tr("battle.outcome.noEffect")} />
                          <Outcome label={tr("battle.outcome.attacksDef")} margin={d.defVsAtk} win={tr("battle.outcome.hold")} lose={tr("battle.outcome.destroyed")} tie={tr("battle.outcome.noEffect")} />
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 pl-1">
                        {!mChosen && <PickStar uid={m.uid} label={tr("battle.pickStarOf", { name: mc.name })} />}
                        {!eChosen && <PickStar uid={e.uid} label={tr("battle.pickStarOf", { name: ec.name })} />}
                      </div>
                    )}
                    <div className={cx("mt-1.5 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-1.5 gap-y-1 pl-1", d && "hidden")}>
                      <span className="text-[10px] uppercase tracking-wider text-faint">{tr("battle.grid")}</span>
                      {eStars.map((t) => <span key={t} className="flex justify-center"><StarBadge star={t} size="sm" name={false} /></span>)}
                      {mStars.map((s) => (
                        <div key={s} className="contents">
                          <span className="flex items-center gap-1.5">
                            <StarBadge star={s} size="sm" />
                            {best === s && <span className="rounded bg-up/15 px-1 text-[9px] font-bold uppercase tracking-wider text-up">{tr("battle.best")}</span>}
                          </span>
                          {eStars.map((t) => <Cell key={t} v={starMatchup(s, t)} />)}
                        </div>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {hidden.map((h) => {
        const hs = h.star && isStar(h.star) ? h.star : null;
        return (
          <section key={h.uid} data-hidden-battle className="animate-rise rounded-xl border border-line bg-panel p-3" onMouseEnter={() => setHighlight([h.uid])} onMouseLeave={() => setHighlight([])}>
            <div className="flex items-center gap-2">
              <span className="rounded bg-enemy/20 px-1 text-[9px] font-bold uppercase tracking-wider text-enemy">Enemy</span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{tr("battle.hidden.name")}</span>
              {hs ? <StarBadge star={hs} size="sm" /> : <PickStar uid={h.uid} label={tr("battle.hidden.pick")} />}
            </div>
            <p className="mt-1 text-[11px] text-muted">{tr("battle.hidden.note")}</p>
            {hs && (
              <ul className="mt-2.5 space-y-2 border-t border-line pt-2.5">
                {field.map((m) => {
                  const mc = getCard(m.cardId);
                  const mChosen = chosenStar(m);
                  const mStars = mChosen ? [mChosen] : stars(mc);
                  return (
                    <li key={m.uid} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1" onMouseEnter={() => setHighlight([m.uid, h.uid])} onMouseLeave={() => setHighlight([h.uid])}>
                      <button onClick={() => openDetail(mc.id)} className="col-span-2 flex items-center gap-2 text-left">
                        <span className="rounded bg-field/20 px-1 text-[9px] font-bold uppercase tracking-wider text-field">Field</span>
                        <span className="min-w-0 flex-1 truncate text-xs text-fg/90">{mc.name}</span>
                      </button>
                      {mStars.map((s) => (
                        <div key={s} className="contents">
                          <span className="pl-1"><StarBadge star={s} size="sm" /></span>
                          <Cell v={starMatchup(s, hs)} />
                        </div>
                      ))}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
