import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type"> {
  label: ReactNode;
  description?: ReactNode;
}

/**
 * Native checkbox with a large hit area. Native inputs work with React Hook Form's
 * `register`, keyboard and screen readers without extra code.
 * Uses React hooks, so render it inside a Client Component.
 */
export function Checkbox({
  label,
  description,
  className,
  id: idProp,
  "aria-describedby": describedByProp,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const descriptionId = description ? `${id}-description` : undefined;
  const describedBy = [descriptionId, describedByProp].filter(Boolean).join(" ") || undefined;

  return (
    <div data-slot="checkbox" className={cn("flex items-start gap-3", className)}>
      <input
        type="checkbox"
        id={id}
        aria-describedby={describedBy}
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-success disabled:cursor-not-allowed"
        {...props}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <label htmlFor={id} className="cursor-pointer text-body-sm text-ink">
          {label}
        </label>
        {description && (
          <span id={descriptionId} className="text-caption text-muted">
            {description}
          </span>
        )}
      </span>
    </div>
  );
}
