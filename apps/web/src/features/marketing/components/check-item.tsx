import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A list item with a check mark. The mark is decorative; the list itself carries meaning. */
export function CheckItem({
  children,
  iconClassName,
  className,
}: {
  children: ReactNode;
  iconClassName?: string;
  className?: string;
}) {
  return (
    <li className={cn("flex items-start gap-2.5", className)}>
      <Check
        aria-hidden="true"
        strokeWidth={3}
        className={cn("mt-[0.2em] size-4 shrink-0 text-success", iconClassName)}
      />
      <span>{children}</span>
    </li>
  );
}
