"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";

import { KenteStripe } from "./kente-stripe";

/**
 * A centred dialog (02/15, 02/16) on Radix Dialog: focus moves inside and is trapped there,
 * Escape and the close button close it, focus returns to whatever opened it, and the page
 * behind can't be read by screen readers or scrolled.
 *
 *   <Dialog open={open} onOpenChange={setOpen}>
 *     <DialogContent title="Schedule a demo" description="…">
 *       …form…
 *       <DialogFooter>…buttons…</DialogFooter>
 *     </DialogContent>
 *   </Dialog>
 */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export interface DialogContentProps extends Omit<
  ComponentProps<typeof DialogPrimitive.Content>,
  "title"
> {
  title: ReactNode;
  /** Read out with the title. Leave it out only when the content explains itself. */
  description?: ReactNode;
  closeLabel?: string;
  size?: "sm" | "md" | "lg";
}

const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" } as const;

export function DialogContent({
  title,
  description,
  closeLabel = "Close",
  size = "md",
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink-deep/60 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6">
        <DialogPrimitive.Content
          data-slot="dialog"
          // With no description, say so explicitly (Radix otherwise warns and points at nothing).
          {...(description ? {} : { "aria-describedby": props["aria-describedby"] })}
          className={cn(
            "pointer-events-auto relative flex max-h-[min(92dvh,56rem)] w-full flex-col overflow-hidden bg-surface-raised text-ink shadow-xl outline-none",
            "rounded-t-3xl sm:rounded-3xl",
            "data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in",
            widths[size],
            className,
          )}
          {...props}
        >
          <KenteStripe size="sm" />
          <div className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-7">
            <div className="flex min-w-0 flex-col gap-1">
              <DialogPrimitive.Title className="font-display text-display-md text-ink">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="font-sans text-body-sm text-muted">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close className="hover-tint -mt-1 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-success">
              <X aria-hidden="true" className="size-5" />
              <span className="sr-only">{closeLabel}</span>
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  );
}

/** The scrolling middle of a dialog. */
export function DialogBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-6 sm:px-7",
        className,
      )}
      {...props}
    />
  );
}

/** The cream strip at the bottom with the buttons, main action last (on the right). */
export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-3 border-t border-line bg-surface-subtle px-6 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7",
        className,
      )}
      {...props}
    />
  );
}
