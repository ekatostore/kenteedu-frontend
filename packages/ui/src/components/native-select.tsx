import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

import { fieldControlClasses } from "./input";

interface NativeSelectProps extends ComponentProps<"select"> {
  wrapperClassName?: string;
}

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
          "group-has-[select:open]:rotate-180",
        )}
      />
    </div>
  );
}
