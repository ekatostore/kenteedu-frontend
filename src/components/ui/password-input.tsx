"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

import { Input } from "./input";

export type PasswordInputProps = Omit<ComponentProps<"input">, "type">;

/**
 * Password field with a show/hide toggle and a Caps Lock warning.
 * The toggle is a separate button (aria-pressed) so the field keeps its own label.
 */
export function PasswordInput({ className, onKeyDown, onKeyUp, id, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  function checkCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    // getModifierState is missing on some virtual keyboards; treat that as "off".
    setCapsLock(event.getModifierState?.("CapsLock") ?? false);
  }

  return (
    <div data-slot="password-input" className="flex flex-col gap-1.5">
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={cn("pr-14", className)}
          onKeyDown={(event) => {
            checkCapsLock(event);
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            checkCapsLock(event);
            onKeyUp?.(event);
          }}
          {...props}
        />
        <button
          type="button"
          aria-controls={id}
          aria-pressed={visible}
          aria-label="Show password"
          onClick={() => setVisible((value) => !value)}
          className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted hover:text-ink"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-5" />
          ) : (
            <Eye aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>
      <p aria-live="polite" className="text-caption font-semibold text-warning-ink empty:hidden">
        {capsLock ? "Caps Lock is on." : ""}
      </p>
    </div>
  );
}
