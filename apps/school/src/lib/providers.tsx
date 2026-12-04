"use client";

import { createQueryClientGetter } from "@repo/api/query";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { isPublicPath, signInPath } from "@/features/auth/paths";

/**
 * Any request that finds the session over (signed out elsewhere, suspended, "keep me signed
 * in" not ticked and the browser reopened) sends the person to sign in, and back afterwards.
 */
const getQueryClient = createQueryClientGetter({
  onSessionEnded: (error) => {
    if (typeof window === "undefined") return;
    const { pathname, search } = window.location;
    if (isPublicPath(pathname)) return;
    // "not_authenticated": never signed in here. Anything else: a session that ended.
    const ended = error.code !== "not_authenticated";
    window.location.assign(signInPath(`${pathname}${search}`, { ended }));
  },
});

export function Providers({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
