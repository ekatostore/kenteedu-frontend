import { ArrowLeft, ArrowRight } from "lucide-react";

import { cn } from "../lib/cn";

/**
 * Which page numbers to show: all of them up to 7, otherwise the first, the last and the
 * ones around the current page, with gaps ("…") between.
 *   pageItems(5, 12) → [1, "gap", 4, 5, 6, "gap", 12]
 */
export function pageItems(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) items.push("gap");
    items.push(page);
  });
  return items;
}

/** "Showing 1–6 of 14 requests". */
export function showingText(page: number, pageSize: number, count: number, noun: string): string {
  if (count === 0) return `No ${noun}`;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, count);
  return `Showing ${first.toLocaleString("en-GH")}–${last.toLocaleString("en-GH")} of ${count.toLocaleString("en-GH")} ${noun}`;
}

export interface PaginationProps {
  page: number;
  pageSize: number;
  count: number;
  totalPages: number;
  /** Plural, for "Showing 1–6 of 14 requests". */
  noun: string;
  onPageChange: (page: number) => void;
  className?: string;
}

const pageButton =
  "hover-tint inline-flex size-11 items-center justify-center rounded-lg font-sans text-body-sm font-bold tabular-nums";

/**
 * The list footer on 02/11 and the other lists. On phones the numbered buttons would not fit
 * (up to nine 44px buttons), so below 640px it shows "Page 3 of 12" between the arrows.
 */
export function Pagination({
  page,
  pageSize,
  count,
  totalPages,
  noun,
  onPageChange,
  className,
}: PaginationProps) {
  return (
    <div
      data-slot="pagination"
      className={cn("flex flex-wrap items-center justify-between gap-4", className)}
    >
      <p className="font-sans text-body-sm text-muted" aria-live="polite">
        {showingText(page, pageSize, count, noun)}
      </p>
      {totalPages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={cn(pageButton, "border border-field bg-surface-raised disabled:opacity-40")}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
            <span className="sr-only">Previous page</span>
          </button>
          {pageItems(page, totalPages).map((item, index) =>
            item === "gap" ? (
              <span
                key={`gap-${index}`}
                aria-hidden="true"
                className="hidden px-1 text-muted sm:inline"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === page ? "page" : undefined}
                onClick={() => onPageChange(item)}
                className={cn(
                  pageButton,
                  "hidden sm:inline-flex",
                  item === page
                    ? "bg-brand text-brand-foreground [--tint:rgb(255_255_255/0.12)]"
                    : "text-ink",
                )}
              >
                <span className="sr-only">{`Page ${item}`}</span>
                <span aria-hidden="true">{item}</span>
              </button>
            ),
          )}
          <span className="px-2 font-sans text-body-sm text-ink tabular-nums sm:hidden">
            {`Page ${page} of ${totalPages}`}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className={cn(pageButton, "border border-field bg-surface-raised disabled:opacity-40")}
          >
            <ArrowRight aria-hidden="true" className="size-5" />
            <span className="sr-only">Next page</span>
          </button>
        </nav>
      )}
    </div>
  );
}
