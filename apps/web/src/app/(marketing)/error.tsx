"use client";

import * as Sentry from "@sentry/nextjs";
import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { StatusPanel } from "@/components/layout/status-panel";
import { Button } from "@repo/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/** Shown in place of a marketing page that failed to render; the header and footer stay. */
export default function MarketingError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    Sentry.captureException(error); // off until NEXT_PUBLIC_SENTRY_DSN is set
    console.error(error);
  }, [error]);

  return (
    <StatusPanel
      icon={<TriangleAlert aria-hidden="true" className="size-8" />}
      eyebrow="Something went wrong"
      title="This page didn’t load properly"
      actions={
        <>
          <Button size="lg" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            Try again
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">Go to the home page</Link>
          </Button>
        </>
      }
    >
      <p>It’s not something you did. Please try again — if it keeps happening, contact us.</p>
      {error.digest && (
        <p className="mt-3 text-caption">
          Reference: <span className="font-mono tabular-nums">{error.digest}</span>
        </p>
      )}
    </StatusPanel>
  );
}
