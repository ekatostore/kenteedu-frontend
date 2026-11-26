import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { fieldControlClasses } from "./input";

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={rows}
      data-slot="textarea"
      className={cn(fieldControlClasses, "min-h-28 resize-y py-3 leading-normal", className)}
      {...props}
    />
  );
}
