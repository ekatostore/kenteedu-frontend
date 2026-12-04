"use client";

import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";

import { Button } from "./button";
import { Dialog, DialogClose, DialogContent, DialogFooter } from "./dialog";

/**
 * "Are you sure?" in the app's own dialog, instead of the browser's confirm() box (which
 * can't be styled, looks like a warning from the browser, and blocks the page).
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: "Delete Room 4?", confirmLabel: "Delete", tone: "danger" })))
 *     return;
 *
 * Put <ConfirmProvider> once around the app. Escape, the close button and Cancel answer
 * false; focus goes back to whatever was focused before.
 */

export interface ConfirmOptions {
  title: ReactNode;
  description?: ReactNode;
  /** The button that goes ahead: say what it does ("Remove the message"). */
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
}

type Ask = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Ask | null>(null);

export function useConfirm(): Ask {
  const ask = use(ConfirmContext);
  if (!ask) throw new Error("useConfirm needs a <ConfirmProvider> around the app.");
  return ask;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const answer = useRef<((value: boolean) => void) | null>(null);

  const ask = useCallback<Ask>((next) => {
    answer.current?.(false); // a question still open is answered "no"
    setOptions(next);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);

  const finish = (value: boolean) => {
    answer.current?.(value);
    answer.current = null;
    setOptions(null);
  };

  return (
    <ConfirmContext value={ask}>
      {children}
      <Dialog open={options !== null} onOpenChange={(open) => !open && finish(false)}>
        {options && (
          <DialogContent
            size="sm"
            role="alertdialog"
            title={options.title}
            description={options.description}
          >
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">{options.cancelLabel ?? "Cancel"}</Button>
              </DialogClose>
              <Button
                variant={options.tone === "primary" ? "primary" : "danger"}
                onClick={() => finish(true)}
              >
                {options.confirmLabel ?? "Continue"}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </ConfirmContext>
  );
}
