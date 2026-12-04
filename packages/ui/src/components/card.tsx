import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** White panel with the cream border used across both apps. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn("rounded-2xl border border-line bg-surface-raised p-6", className)}
      {...props}
    />
  );
}

/** Card heading row: title on the left, an optional link or action on the right. */
export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("mb-4 flex flex-wrap items-baseline justify-between gap-3", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, children, ...props }: ComponentProps<"h2">) {
  return (
    <h2 className={cn("text-display-md text-ink", className)} {...props}>
      {children}
    </h2>
  );
}
