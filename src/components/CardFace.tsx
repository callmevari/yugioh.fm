"use client";

import { useState } from "react";
import { cardColor, isMonster, pad3 } from "@/lib/cards";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import type { Card } from "@/lib/types";

const r2 = (n: number) => Math.round(n * 100) / 100;

function polygon(sides: number, radius: number, rotation: number) {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    pts.push(r2(50 + Math.cos(a) * radius) + "," + r2(50 + Math.sin(a) * radius));
  }
  return pts.join(" ");
}

/**
 * Original, deterministic emblem for each card (the app ships no game artwork):
 * the shape is derived from the card's number and level, the color from its attribute.
 */
export function Sigil({ card, className }: { card: Card; className?: string }) {
  const monster = isMonster(card);
  const sides = monster ? 3 + (card.id % 5) : 4;
  const rot = ((card.id * 37) % 360) * (Math.PI / 180);
  const rings = monster ? Math.min(4, 1 + Math.ceil(card.level / 2.5)) : 2;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r="46" fill="currentColor" fillOpacity="0.06" />
      {Array.from({ length: rings }, (_, i) => (
        <polygon
          key={i}
          points={polygon(sides, 42 - i * (30 / rings), rot + i * (Math.PI / sides))}
          fill="currentColor"
          fillOpacity={0.05 + i * 0.05}
          stroke="currentColor"
          strokeOpacity={0.35 + i * 0.18}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      ))}
      <circle cx="50" cy="50" r={monster ? 3.5 : 7} fill="currentColor" fillOpacity="0.9" />
    </svg>
  );
}

/**
 * Optional card pictures supplied by whoever runs the app: files named by card number
 * (001.webp … 722.webp) inside public/cards/. Enable with NEXT_PUBLIC_CARD_IMAGES=webp
 * (or png / jpg). The project ships none; cards without a file fall back to the emblem.
 */
const IMAGE_EXT = process.env.NEXT_PUBLIC_CARD_IMAGES;

const imageSrc = (card: Card) => "/cards/" + pad3(card.id) + "." + IMAGE_EXT;

/** Square thumbnail: a crop of the supplied picture, or the emblem. */
function CardThumb({ card }: { card: Card }) {
  const [failed, setFailed] = useState(false);
  if (!IMAGE_EXT || failed) return <Sigil card={card} className="h-6 w-6" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageSrc(card)} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} className="h-full w-full scale-[1.9] object-cover object-[50%_38%]" />
  );
}

type Size = "sm" | "md" | "lg";

export function CardFace({ card, size = "md", className, delta = 0 }: { card: Card; size?: Size; className?: string; /** Terrain modifier to show applied to ATK/DEF. */ delta?: number }) {
  const monster = isMonster(card);
  const color = cardColor(card);
  const [failed, setFailed] = useState(false);
  if (IMAGE_EXT && !failed) {
    return (
      <div
        style={{ "--c": color } as React.CSSProperties}
        className={cx(
          "relative aspect-[5/7] w-full overflow-hidden border border-[color-mix(in_oklab,var(--c)_28%,transparent)] bg-black",
          size === "sm" ? "rounded-lg" : size === "lg" ? "rounded-2xl" : "rounded-xl",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(card)} alt={card.name} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover object-top" />
        <div className={cx("absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent", size === "sm" ? "px-1.5 pb-1 pt-4" : "px-2 pb-1.5 pt-6")}>
          {size !== "sm" && <div className={cx("truncate font-medium leading-tight text-fg", size === "lg" ? "text-base" : "text-[11px]")}>{card.name}</div>}
          <div className={cx("flex items-center justify-between font-mono tnum leading-none", size === "sm" ? "text-[9px]" : size === "lg" ? "mt-1.5 text-base" : "mt-1 text-[11px]")}>
            {monster ? (
              <>
                <span className={cx("font-semibold", delta > 0 ? "text-up" : delta < 0 ? "text-down" : "text-gold")}>{Math.max(0, card.atk + delta)}</span>
                {size !== "sm" && <span className={delta > 0 ? "text-up/80" : delta < 0 ? "text-down/80" : "text-white/70"}>{Math.max(0, card.def + delta)}</span>}
              </>
            ) : (
              <span className="uppercase tracking-wider text-[color:var(--c)]">{card.type}</span>
            )}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div
      style={{ "--c": color } as React.CSSProperties}
      className={cx(
        "relative flex aspect-[5/7] w-full flex-col overflow-hidden border border-[color-mix(in_oklab,var(--c)_28%,transparent)]",
        "bg-[linear-gradient(165deg,color-mix(in_oklab,var(--c)_20%,#111214),#0c0d0f_72%)]",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]",
        size === "sm" ? "rounded-lg p-1.5" : size === "lg" ? "rounded-2xl p-4" : "rounded-xl p-2.5",
        className,
      )}
    >
      <div className={cx("flex items-center justify-between font-mono leading-none text-white/45", size === "sm" ? "text-[8px]" : size === "lg" ? "text-xs" : "text-[10px]")}>
        <span>{pad3(card.id)}</span>
        {monster ? <span className="text-[color:var(--c)]">{"★" + card.level}</span> : <span className="uppercase tracking-wider text-[color:var(--c)]">{card.type}</span>}
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center text-[color:var(--c)]">
        <Sigil card={card} className={cx("h-full max-h-full", size === "sm" ? "w-[78%]" : "w-[72%]")} />
      </div>
      <div className={cx("font-medium leading-tight text-fg", size === "sm" ? "line-clamp-2 min-h-[2.4em] text-[9px]" : size === "lg" ? "text-lg" : "line-clamp-2 min-h-[2.5em] text-[11.5px]")}>
        {card.name}
      </div>
      {size !== "sm" && (
        <div className={cx("truncate text-white/40", size === "lg" ? "mt-1 text-xs" : "mt-0.5 text-[9.5px]")}>
          {monster ? card.type + " · " + card.attr : tr("ui.cardOf", { type: card.type })}
        </div>
      )}
      <div className={cx("flex items-center justify-between font-mono tnum leading-none", size === "sm" ? "mt-1 text-[9px]" : size === "lg" ? "mt-3 text-base" : "mt-1.5 text-[11px]")}>
        {monster ? (
          <>
            <span className={cx("font-semibold", delta > 0 ? "text-up" : delta < 0 ? "text-down" : "text-gold")}>{Math.max(0, card.atk + delta)}</span>
            {size !== "sm" && <span className={delta > 0 ? "text-up/80" : delta < 0 ? "text-down/80" : "text-white/55"}>{Math.max(0, card.def + delta)}</span>}
          </>
        ) : (
          <span className="text-white/30">—</span>
        )}
      </div>
    </div>
  );
}

/** Compact one-line representation used in lists and pickers. */
export function CardLine({ card, right, dim }: { card: Card; right?: React.ReactNode; dim?: boolean }) {
  const monster = isMonster(card);
  return (
    <span className={cx("flex min-w-0 flex-1 items-center gap-2.5", dim && "opacity-50")}>
      <span style={{ color: cardColor(card) }} className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-white/[0.03]">
        <CardThumb card={card} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] font-medium text-fg">{card.name}</span>
        <span className="block truncate text-[11px] text-muted">
          <span className="font-mono text-faint">{"#" + pad3(card.id)}</span> · {monster ? card.type + " · " + card.attr + " · ★" + card.level : card.type}
        </span>
      </span>
      {right ??
        (monster && (
          <span className="shrink-0 text-right font-mono text-[12px] tnum">
            <span className="font-semibold text-gold">{card.atk}</span>
            <span className="text-faint"> / </span>
            <span className="text-fg/70">{card.def}</span>
          </span>
        ))}
    </span>
  );
}
