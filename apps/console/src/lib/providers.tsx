"use client";

import { createQueryClientGetter } from "@repo/api/query";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { signInPath } from "@/features/auth/paths";

const getQueryClient = createQueryClientGetter({
  onSessionEnded: (error) => {
    if (typeof window === "undefined") return;
    const { pathname, search } = window.location;
    if (pathname.startsWith("/sign-in") || pathname.startsWith("/setup")) return;
    const ended = error.code !== "not_authenticated";
    window.location.assign(signInPath(`${pathname}${search}`, { ended }));
  },
});

export function Providers({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
