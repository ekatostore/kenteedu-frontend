import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Shared look for text inputs, selects and textareas. 16px text prevents iOS zoom on focus. */
export const fieldControlClasses = cn(
  "w-full min-w-0 rounded-md border border-field bg-surface-raised px-3.5 text-body text-ink",
  "placeholder:text-muted",
  "aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:outline-danger",
  "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-muted",
  "read-only:bg-surface-subtle",
);

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldControlClasses, "min-h-12 py-2.5", className)}
      {...props}
    />
  );
}
