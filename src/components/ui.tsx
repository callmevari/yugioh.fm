"use client";

import { Fragment, type ReactNode } from "react";
import { cx } from "@/lib/hooks";
import type { BoardZone } from "@/lib/types";

/**
 * A translated sentence with components in its {placeholders}:
 * rich(tr("lab.fusesWith"), { card: <b>…</b> }). Word order follows the language.
 */
export function rich(text: string, nodes: Record<string, ReactNode>): ReactNode {
  return text.split(/\{(\w+)\}/).map((part, i) => <Fragment key={i}>{i % 2 ? (part in nodes ? nodes[part] : "{" + part + "}") : part}</Fragment>);
}

export function Segmented<T extends string>({
  value, onChange, options, size = "md", label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; title?: string }[];
  size?: "sm" | "md";
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg border border-line bg-white/[0.03] p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-md font-medium transition-all duration-150",
            size === "sm" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs",
            value === o.value ? "bg-white/[0.1] text-fg shadow-sm" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, children, title }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; title?: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      title={title}
      onClick={() => onChange(!checked)}
      className="group inline-flex items-center gap-2 text-xs text-muted transition-colors hover:text-fg"
    >
      <span className={cx("relative h-4 w-7 rounded-full transition-colors duration-200", checked ? "bg-hand" : "bg-white/15")}>
        <span className={cx("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all duration-200", checked ? "left-3.5" : "left-0.5")} />
      </span>
      <span className={checked ? "text-fg" : undefined}>{children}</span>
    </button>
  );
}

export function Button({
  children, onClick, variant = "ghost", disabled, title, className, kb,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "ghost" | "solid" | "outline";
  disabled?: boolean;
  title?: string;
  className?: string;
  /** Name the keyboard shortcuts use to find this button. */
  kb?: string;
}) {
  return (
    <button
      data-kb={kb}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.97] disabled:opacity-40",
        variant === "solid" && "bg-fg text-bg hover:bg-white",
        variant === "outline" && "border border-line-strong text-fg hover:bg-white/[0.06]",
        variant === "ghost" && "text-muted hover:bg-white/[0.06] hover:text-fg",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ZoneChip({ zone, className }: { zone: BoardZone; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-4 items-center rounded px-1 text-[9px] font-bold uppercase tracking-wider",
        zone === "hand" ? "bg-hand/20 text-hand" : zone === "field" ? "bg-field/20 text-field" : zone === "magic" ? "bg-magic/20 text-magic" : "bg-enemy/20 text-enemy",
        className,
      )}
    >
      {zone === "hand" ? "Hand" : zone === "field" ? "Field" : zone === "magic" ? "Magic" : "Enemy"}
    </span>
  );
}

export function Stat({ label, value, tone }: { label: string; value: number; tone?: "atk" | "def" }) {
  return (
    <span className="inline-flex items-baseline gap-1 font-mono tnum">
      <span className="text-[0.7em] font-medium uppercase tracking-wider text-faint">{label}</span>
      <span className={cx("font-semibold", tone === "atk" ? "text-gold" : "text-fg/90")}>{value}</span>
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
      <p className="text-sm font-medium text-fg/90">{title}</p>
      {children && <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted">{children}</p>}
    </div>
  );
}
