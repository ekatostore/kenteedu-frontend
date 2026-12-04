"use client";

import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Rule } from "./password-rules";

const STRENGTH_WORDS = ["Too weak", "Weak", "Fair", "Good", "Strong"];

/**
 * The bar and checklist under a new password (03/11). The bar is decorative; the words and
 * the list say the same for screen readers.
 */
export function PasswordChecklist({
  id,
  rules,
  strength,
}: {
  id?: string;
  rules: Rule[];
  strength: number;
}) {
  const percent = Math.max(0, Math.min(4, strength)) * 25;
  return (
    <div id={id} className="flex flex-col gap-3 font-sans">
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-muted">
        <div
          className={strength >= 4 ? "h-full bg-success" : "h-full bg-accent"}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="sr-only">Password strength: {STRENGTH_WORDS[strength] ?? STRENGTH_WORDS[0]}.</p>
      <ul className="grid gap-x-6 gap-y-1.5 text-body-sm sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-2 ${rule.met ? "text-success" : "text-ink-soft"}`}
          >
            {rule.met ? (
              <Check aria-hidden="true" className="size-4 shrink-0" />
            ) : (
              <X aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span>{`${rule.label}${rule.met ? "" : " (not yet)"}`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The 6-digit code (03/12). One field rather than six boxes, so pasting, the phone's
 * "from Messages" suggestion and screen readers all just work.
 */
export function CodeField({
  value,
  onChange,
  error,
  label = "6-digit code",
  focusFirst = false,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  label?: string;
  /** Move focus here when the step appears: it's the only thing the person came to type. */
  focusFirst?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focusFirst) input.current?.focus();
  }, [focusFirst]);
  return (
    <Field label={label} required error={error}>
      {(control) => (
        <Input
          {...control}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          ref={input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-16 text-center font-mono text-display-md tracking-[0.5em] tabular-nums"
        />
      )}
    </Field>
  );
}

/** Seconds left before another code can be asked for; restart() starts it again. */
export function useCountdown(initialSeconds: number) {
  const [until, setUntil] = useState(() => Date.now() + initialSeconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (left <= 0) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [left]);

  return {
    left,
    restart: (seconds: number) => {
      const start = Date.now();
      setNow(start);
      setUntil(start + seconds * 1000);
    },
  };
}
