import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface RadioCardProps extends Omit<ComponentProps<"input">, "type" | "title"> {
  title: ReactNode;
  description?: ReactNode;
}

/**
 * A native radio button presented as a selectable card. Group cards with the same `name`
 * inside a <FieldSet>; arrow keys move between them natively.
 */
export function RadioCard({ title, description, className, ...props }: RadioCardProps) {
  return (
    <label
      data-slot="radio-card"
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border border-field bg-surface-raised p-4",
        "has-[:checked]:border-success has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-success)]",
        // The card shows the focus ring so it's visible around the whole option.
        "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
        className,
      )}
    >
      <input
        type="radio"
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-success focus-visible:outline-none"
        {...props}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-label text-ink">{title}</span>
        {description && <span className="text-caption text-muted">{description}</span>}
      </span>
    </label>
  );
}
