import Link from "next/link";
import { tr } from "@/i18n";
import { cx } from "@/lib/hooks";
import { edgeTitle, type StarEdge } from "@/lib/analysis";
import { STAR_META, type Star } from "@/lib/rules";

export function StarBadge({ star, size = "md", name = true, className }: { star: Star; size?: "sm" | "md" | "lg"; name?: boolean; className?: string }) {
  const m = STAR_META[star];
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap", size === "sm" ? "text-[11px]" : size === "lg" ? "text-base" : "text-xs", className)}>
      <span aria-hidden style={{ color: m.color }} className={cx("font-sans leading-none", size === "lg" ? "text-xl" : size === "sm" ? "text-[13px]" : "text-[15px]")}>
        {m.symbol}
      </span>
      {name ? <span className="text-fg/90">{star}</span> : <span className="sr-only">{star}</span>}
    </span>
  );
}

const ICONS: Record<number, React.ReactNode> = {
  0: <circle cx="8" cy="8" r="4.5" strokeDasharray="2 2.4" />,
  1: <path d="M8 2 3.5 9.5h9L8 2Zm0 7.5V14" />,
  2: <><path d="M1.5 12.5c2-3 4-3 6 0s4.5 3 7 0" /><circle cx="11" cy="4.5" r="1.6" /></>,
  3: <path d="M1.5 13 6 4.5l3 5 1.6-2.2L14.5 13Z" />,
  4: <path d="M4 13.5c0-4 .4-6 2-8.5M8 13.5V3M12 13.5c0-4-.4-6-2-8.5" />,
  5: <path d="M1.5 6c1.5-1.6 3-1.6 4.4 0s2.9 1.6 4.3 0 2.9-1.6 4.3 0M1.5 10.5c1.5-1.6 3-1.6 4.4 0s2.9 1.6 4.3 0 2.9-1.6 4.3 0" />,
  6: <path d="M12.8 9.6A5.6 5.6 0 0 1 6.4 3.2a5.6 5.6 0 1 0 6.4 6.4Z" />,
};

/** Original line icons for the normal field (0) and the six terrains (1 to 6). */
export function TerrainIcon({ id, className }: { id: number; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className={cx("h-4 w-4 shrink-0", className)} aria-hidden>
      {ICONS[id] ?? ICONS[0]}
    </svg>
  );
}

/** Signed stat change pill: green up, orange down. */
export function Delta({ value, className }: { value: number; className?: string }) {
  if (!value) return null;
  return (
    <span className={cx("inline-flex items-center gap-0.5 whitespace-nowrap font-mono text-[10px] font-semibold tnum", value > 0 ? "text-up" : "text-down", className)}>
      <span aria-hidden>{value > 0 ? "▲" : "▼"}</span>
      {(value > 0 ? "+" : "−") + Math.abs(value)}
    </span>
  );
}

/** Small "i" that explains a mechanic on hover/focus and links to the full guide. */
export function Hint({ text, href }: { text: string; href?: string }) {
  const cls = "grid h-4 w-4 shrink-0 place-items-center rounded-full border border-line-strong text-[9px] font-semibold text-muted transition-colors hover:border-fg/40 hover:text-fg";
  return href ? (
    <Link href={href} title={text} aria-label={text} className={cls}>i</Link>
  ) : (
    <span title={text} aria-label={text} tabIndex={0} className={cls}>i</span>
  );
}

/**
 * Marks a card whose guardian star has the advantage against a card of the ENEMY FIELD
 * (green, +500) or, with `risk`, the disadvantage (orange, −500).
 */
export function StarEdgeBadge({ edges, risk, compact, className }: { edges: StarEdge[]; risk?: boolean; compact?: boolean; className?: string }) {
  if (!edges.length) return null;
  const sure = edges.some((e) => e.vs.some((v) => v.sure));
  const label = tr("ui.starEdge." + (risk ? (sure ? "riskSure" : "riskMaybe") : sure ? "edgeSure" : "edgeMaybe"), { detail: edgeTitle(edges, risk) });
  return (
    <span
      {...(risk ? { "data-star-risk": sure ? "sure" : "maybe" } : { "data-star-edge": sure ? "sure" : "maybe" })}
      title={label}
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1 font-mono text-[10px] font-semibold leading-none tnum backdrop-blur",
        compact ? "h-5" : "h-6",
        risk
          ? sure ? "border-down/60 bg-black/80 text-down" : "border-dashed border-down/50 bg-black/75 text-down/85"
          : sure ? "border-up/60 bg-black/80 text-up shadow-[0_0_12px_-2px_rgb(155_226_122/0.6)]" : "border-dashed border-up/50 bg-black/75 text-up/85",
        className,
      )}
    >
      {edges.map((e) => (
        <span key={e.star} aria-hidden style={{ color: STAR_META[e.star].color }} className="font-sans text-[13px] leading-none">{STAR_META[e.star].symbol}</span>
      ))}
      <span>{(risk ? "−500" : "+500") + (sure ? "" : "?")}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
