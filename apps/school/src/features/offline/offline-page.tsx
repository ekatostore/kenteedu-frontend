"use client";

import { Button } from "@repo/ui/button";
import { WifiOff } from "lucide-react";
import Link from "next/link";

const link =
  "flex min-h-12 items-center rounded-xl border border-line bg-surface-raised px-4 font-sans text-body font-bold text-ink hover:bg-surface-sunken";

export function OfflinePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
      <div className="flex w-full max-w-md flex-col gap-5">
        <WifiOff aria-hidden="true" className="size-10 text-muted" />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-display-md text-ink">You’re offline</h1>
          <p className="font-sans text-body text-ink-soft">
            This page needs a connection. Registers and the gradebook work offline: what you save
            stays on this phone and goes to the school when you’re back online.
          </p>
        </div>
        <nav aria-label="Works offline" className="flex flex-col gap-2">
          <Link href="/attendance" className={link}>
            Take attendance
          </Link>
          <Link href="/exams/gradebook" className={link}>
            Gradebook
          </Link>
          <Link href="/changes" className={link}>
            Changes on this phone
          </Link>
        </nav>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    </main>
  );
}
