"use client";

import { isSessionEnded } from "@repo/api/query";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Spinner } from "@repo/ui/spinner";
import type { ReactNode } from "react";

import { SessionProvider, useMe } from "@/features/auth/session";

import { ConsoleShell } from "./console-shell";

/**
 * Everything after sign-in: checks the session first, then shows the console. When nobody
 * is signed in, the query client sends the browser to /sign-in (lib/providers.tsx).
 */
export function ConsoleGate({ children }: { children: ReactNode }) {
  const me = useMe();
  const signedOut = me.isError && isSessionEnded(me.error);

  if (me.isSuccess) {
    return (
      <SessionProvider staff={me.data}>
        <ConsoleShell>{children}</ConsoleShell>
      </SessionProvider>
    );
  }

  if (me.isError && !signedOut) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
        <div className="flex max-w-md flex-col gap-4">
          <Alert tone="danger" role="alert" title="We couldn’t open the console">
            {me.error.message}
          </Alert>
          <Button variant="outline" onClick={() => void me.refetch()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface">
      <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
        <Spinner /> {signedOut ? "Taking you to sign in…" : "Opening the console…"}
      </p>
    </main>
  );
}
