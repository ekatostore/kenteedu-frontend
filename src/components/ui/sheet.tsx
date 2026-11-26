"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Side panel built on Radix Dialog: focus is trapped inside, Escape closes it, focus returns
 * to the trigger, and the page behind is hidden from screen readers and can't scroll.
 * Slides with transform; the overlay fades with opacity.
 */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;

export interface SheetContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  /** Dark uses the brand surface (mobile navigation); light uses the cream surface. */
  tone?: "dark" | "light";
  closeLabel?: string;
}

export function SheetContent({
  className,
  children,
  tone = "dark",
  closeLabel = "Close",
  ...props
}: SheetContentProps) {
  const isDark = tone === "dark";

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink-deep/60 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content
        data-slot="sheet"
        data-surface={isDark ? "dark" : undefined}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-[min(22rem,88vw)] flex-col overflow-y-auto shadow-xl outline-none",
          "data-[state=closed]:animate-sheet-out-right data-[state=open]:animate-sheet-in-right",
          isDark ? "bg-brand text-white" : "bg-surface text-ink",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          className={cn(
            "hover-tint absolute top-4 right-4 inline-flex size-11 items-center justify-center rounded-lg border",
            isDark
              ? "border-white/30 text-white [--tint:rgb(255_255_255/0.1)]"
              : "border-field bg-surface-raised text-ink",
          )}
        >
          <X aria-hidden="true" className="size-5" />
          <span className="sr-only">{closeLabel}</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
