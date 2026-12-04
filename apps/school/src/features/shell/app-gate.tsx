"use client";

import { isSessionEnded } from "@repo/api/query";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Spinner } from "@repo/ui/spinner";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { SessionProvider, useMe, useSession } from "@/features/auth/session";
import { unavailableReason } from "@/features/school/api";
import { SchoolUnavailable } from "@/features/school/school-unavailable";

import { AppShell } from "./app-shell";

function Opening({ label }: { label: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface">
      <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
        <Spinner /> {label}
      </p>
    </main>
  );
}

/**
 * Until the school is launched, the people who can run setup are taken there (03/03). My
 * profile stays open, so they can still turn on two-step or change their password.
 */
function SetupFirst({ children }: { children: ReactNode }) {
  const { account, can } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const send =
    account.setup.required && can("settings", "edit") && !pathname.startsWith("/profile");

  useEffect(() => {
    if (send) router.replace("/setup");
  }, [send, router]);

  if (send) return <Opening label="Opening setup…" />;
  return children;
}

/**
 * Everything after sign-in: checks the session first, then shows the app. When nobody is
 * signed in, the query client sends the browser to /sign-in (lib/providers.tsx). If the API
 * refuses the whole school (suspended, being updated…), that's all that shows.
 */
export function AppGate({ children }: { children: ReactNode }) {
  const me = useMe();
  const signedOut = me.isError && isSessionEnded(me.error);

  if (me.isSuccess) {
    return (
      <SessionProvider account={me.data}>
        <SetupFirst>
          <AppShell>{children}</AppShell>
        </SetupFirst>
      </SessionProvider>
    );
  }

  if (me.isError && !signedOut) {
    const reason = unavailableReason(me.error);
    if (reason) {
      return (
        <SchoolUnavailable
          reason={reason}
          message={me.error.message}
          onRetry={() => void me.refetch()}
        />
      );
    }
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
        <div className="flex max-w-md flex-col gap-4">
          <Alert tone="danger" role="alert" title="We couldn’t open your school">
            {me.error.message}
          </Alert>
          <Button variant="outline" onClick={() => void me.refetch()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return <Opening label={signedOut ? "Taking you to sign in…" : "Opening your school…"} />;
}
