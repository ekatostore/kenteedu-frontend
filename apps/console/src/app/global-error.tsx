"use client";

import { brand } from "@repo/ui/brand";
import { cn } from "@repo/ui/cn";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { fontDisplay, fontFallback, fontSans } from "./fonts";

import "@/styles/globals.css";

/**
 * Last-resort screen when the root layout itself fails (it replaces <html>, so no shell or
 * providers). Reports the error to Sentry when NEXT_PUBLIC_SENTRY_DSN is set.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    console.error(error);
  }, [error]);

  return (
    <html
      lang={brand.lang}
      className={cn(fontSans.variable, fontDisplay.variable, fontFallback.variable)}
    >
      <body>
        <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-brand px-6 text-center text-white">
          <h1 className="max-w-xl font-display text-display-lg">Something went wrong</h1>
          <p className="max-w-md font-sans text-body text-on-dark">
            The page couldn’t load. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            className="min-h-12 rounded-lg bg-accent px-5 font-sans text-body-sm font-bold text-accent-foreground"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
