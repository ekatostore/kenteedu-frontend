"use client";

import { ApiError } from "@repo/api";
import { Button } from "@repo/ui/button";
import { Spinner } from "@repo/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthHeading, AuthShell } from "@/features/auth/auth-shell";

import { enterSupport } from "./api";

function Entering() {
  const params = useSearchParams();
  // The link works once: read it, then take it out of the address bar.
  const [ticket] = useState(() => params.get("ticket") ?? "");
  const entry = useQuery({
    queryKey: ["school", "support-enter", ticket],
    queryFn: () => enterSupport(ticket),
    enabled: ticket !== "",
    retry: false,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (ticket) window.history.replaceState(null, "", "/support/enter");
  }, [ticket]);

  useEffect(() => {
    // A full load, so the whole app starts with the support session.
    if (entry.isSuccess) window.location.replace("/dashboard");
  }, [entry.isSuccess]);

  if (!ticket || entry.isError) {
    const message =
      entry.error instanceof ApiError
        ? entry.error.message
        : "Open the school again from the KenteEdu console.";
    return (
      <>
        <AuthHeading eyebrow="KenteEdu support" title="This link doesn’t work">
          {message}
        </AuthHeading>
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href="/sign-in">Go to sign-in</Link>
        </Button>
      </>
    );
  }
  return (
    <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
      <Spinner /> Opening the school as KenteEdu support (view only)…
    </p>
  );
}

/** /support/enter?ticket=…: the KenteEdu console's one-time link for support sign-in. */
export function SupportEnterPage() {
  return (
    <AuthShell>
      <Entering />
    </AuthShell>
  );
}
