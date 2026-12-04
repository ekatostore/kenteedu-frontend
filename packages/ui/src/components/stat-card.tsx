import type { ReactNode } from "react";

import { cn } from "../lib/cn";

const bars = {
  green: "bg-success",
  gold: "bg-accent",
  red: "bg-danger",
  ink: "bg-ink",
} as const;

export interface StatCardProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  /** The short coloured bar under the figure (02/02). */
  bar?: keyof typeof bars;
  className?: string;
}

/** A headline figure: "Schools · 42 · 38 active · 3 trial · 1 read-only". */
export function StatCard({ label, value, detail, bar, className }: StatCardProps) {
  return (
    <div
      data-slot="stat-card"
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-2xl border border-line bg-surface-raised p-6",
        className,
      )}
    >
      <p className="font-sans text-body-sm text-muted">{label}</p>
      <p className="font-display text-display-lg text-ink tabular-nums">{value}</p>
      {detail && <p className="font-sans text-body-sm text-muted">{detail}</p>}
      {bar && <span aria-hidden="true" className={cn("mt-2 h-1 w-10 rounded-full", bars[bar])} />}
    </div>
  );
}
