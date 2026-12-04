"use client";

import { useEffect } from "react";

/**
 * Registers the service worker (public/sw.js, P1): the installable app, pages that open
 * offline and phone notifications. On by default in production builds; for `bun run dev` set
 * NEXT_PUBLIC_ENABLE_SW=true (it keeps code, so reload twice after changes).
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const on =
      process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENABLE_SW === "true";
    if (!on) return;
    const build = process.env.NEXT_PUBLIC_APP_BUILD ?? "dev";
    void navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(build)}`, { scope: "/" })
      .catch(() => undefined); // the app works without it
  }, []);
  return null;
}
