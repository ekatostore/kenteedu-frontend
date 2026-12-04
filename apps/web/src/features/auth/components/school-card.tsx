import type { ReactNode } from "react";

import { schoolHost } from "@/lib/tenant";
import { cn } from "@/lib/utils";

import type { School } from "../api";

/** "Accra Grace Academy" → "AG". TODO(backend): show the school's crest once the API returns it. */
function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => /^[A-Za-z]/.test(word));
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export interface SchoolCardProps {
  school: School;
  /** Optional button on the right, e.g. "Change". */
  action?: ReactNode;
  className?: string;
}

/**
 * Which school you are signing in to. Built from spans so it can also sit inside a
 * <button> (search results).
 */
export function SchoolCard({ school, action, className }: SchoolCardProps) {
  return (
    <span
      className={cn(
        "flex items-center gap-3 rounded-xl border border-line bg-surface-raised p-3",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand font-display text-[1.0625rem] font-semibold text-white"
      >
        {initials(school.name)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-bold text-ink">{school.name}</span>
        <span className="truncate text-caption text-muted">
          {school.town} · {schoolHost(school.slug)}
        </span>
      </span>
      {action}
    </span>
  );
}
