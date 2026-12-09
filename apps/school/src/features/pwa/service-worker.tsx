"use client";

import { useEffect } from "react";

export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const on =
      process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENABLE_SW === "true";
    if (!on) {
      void navigator.serviceWorker
        .getRegistrations()
        .then((all) => Promise.all(all.map((registration) => registration.unregister())))
        .catch(() => undefined);
      return;
    }
    const build = process.env.NEXT_PUBLIC_APP_BUILD ?? "dev";
    void navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(build)}`, { scope: "/" })
      .catch(() => undefined);
  }, []);
  return null;
}
