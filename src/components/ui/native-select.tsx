import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { fieldControlClasses } from "./input";

interface NativeSelectProps extends ComponentProps<"select"> {
  wrapperClassName?: string;
}

/**
 * A styled native <select> — the only kind of dropdown in this app. Native beats a custom
 * listbox: it opens the phone's own picker, works with every screen reader and keyboard,
 * and needs no JavaScript.
 *
 * Styling (globals.css, "Native select"):
 * - Everywhere: field-matching box, muted text while the "Choose…" placeholder is selected,
 *   our own chevron (darker on hover, green on focus, red when invalid).
 * - Browsers with customizable selects (Chrome and Edge 135+) on a mouse or trackpad: the open
 *   list is styled too — rounded card, roomy options, a tick on the chosen one, and the
 *   chevron flips while open. Phones and other browsers keep the system picker.
 *
 * Put a disabled `<option value="">Choose…</option>` first for a placeholder: it shows in the
 * closed field but is left out of the styled list.
 */
export function NativeSelect({
  className,
  wrapperClassName,
  children,
  ...props
}: NativeSelectProps) {
  return (
    <div data-slot="native-select" className={cn("group relative", wrapperClassName)}>
      <select
        className={cn(
          fieldControlClasses,
          "min-h-12 cursor-pointer py-2.5 pr-11 hover:border-muted",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-muted",
          "transition-transform duration-200 ease-out",
          "group-focus-within:text-success group-hover:text-ink-soft",
          "group-has-[select[aria-invalid=true]]:text-danger",
          "group-has-[select:disabled]:opacity-50",
          // Only browsers that support :open (customizable selects) flip the chevron.
          "group-has-[select:open]:rotate-180",
        )}
      />
    </div>
  );
}
