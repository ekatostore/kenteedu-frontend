import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

export interface SwitchProps extends Omit<ComponentProps<"button">, "onChange" | "role"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Read out with the switch, e.g. "Term plan switched on". Required: a switch has no text. */
  label: string;
}

/**
 * An on/off switch (02/07's plan toggles). A button with role="switch", so Space and Enter
 * flip it and screen readers say "on" or "off".
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  className,
  disabled,
  ...props
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      data-slot="switch"
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-150",
        "disabled:cursor-not-allowed disabled:opacity-55",
        checked ? "border-success bg-success" : "border-field bg-surface-muted",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-6 rounded-full bg-white shadow-sm transition-transform duration-150",
          checked ? "translate-x-6" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
