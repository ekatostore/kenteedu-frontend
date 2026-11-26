"use client";

import Link from "next/link";
import { useEffect } from "react";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import { fontBody, fontDisplay, fontFallback, fontSans } from "./fonts";

import "@/styles/globals.css";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Last-resort screen when the root layout itself fails. It replaces <html>, so it can't rely
 * on the shell or any provider — keep it dependency-free.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // TODO(backend): report to the error-monitoring service once one is chosen.
    console.error(error);
  }, [error]);

  return (
    <html
      lang={siteConfig.lang}
      className={cn(
        fontSans.variable,
        fontBody.variable,
        fontDisplay.variable,
        fontFallback.variable,
      )}
    >
      <body>
        <main
          data-surface="dark"
          className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-brand px-6 text-center text-white"
        >
          <h1 className="max-w-xl text-display-lg">Something went wrong</h1>
          <p className="max-w-md text-lead text-on-dark">
            {siteConfig.name} couldn’t load. Please try again in a moment.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="min-h-12 rounded-lg bg-accent px-5 text-body-sm font-bold text-accent-foreground"
            >
              Try again
            </button>
            <Link
              href="/"
              prefetch={false}
              className="inline-flex min-h-12 items-center rounded-lg border-[1.5px] border-white/50 px-5 text-body-sm font-bold"
            >
              Go to the home page
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
