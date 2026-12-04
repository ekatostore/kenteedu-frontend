"use client";

import * as Sentry from "@sentry/nextjs";
import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@repo/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/** Shown inside the auth layout when a sign-in screen fails to render. */
export default function AuthError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    Sentry.captureException(error); // off until NEXT_PUBLIC_SENTRY_DSN is set
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-display-md text-ink">Sign-in didn’t load properly</h1>
      <p className="text-body text-muted">
        It’s not something you did. Please try again — if it keeps happening, contact us.
      </p>
      {error.digest && (
        <p className="text-caption text-muted">
          Reference: <span className="font-mono tabular-nums">{error.digest}</span>
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={reset}>
          <RotateCcw aria-hidden="true" />
          Try again
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Go to the home page</Link>
        </Button>
      </div>
    </div>
  );
}
