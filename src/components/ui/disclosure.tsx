import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface DisclosureProps extends Omit<ComponentProps<"details">, "children"> {
  summary: ReactNode;
  children: ReactNode;
}

/**
 * Expand/collapse built on native <details>. No JavaScript, the answer text stays in the HTML
 * (search engines and find-in-page can see it), and keyboard support comes for free.
 * Opening animates opacity/transform only; closing is instant.
 */
export function Disclosure({ summary, children, className, ...props }: DisclosureProps) {
  return (
    <details
      data-slot="disclosure"
      className={cn("group rounded-xl border border-line bg-surface-raised", className)}
      {...props}
    >
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-5 text-title text-ink",
          "[&::-webkit-details-marker]:hidden",
        )}
      >
        <span>{summary}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-5 shrink-0 text-muted transition-transform duration-200 ease-out group-open:rotate-180"
        />
      </summary>
      <div className="px-5 pb-5 text-body-sm text-muted group-open:animate-disclose">
        {children}
      </div>
    </details>
  );
}
