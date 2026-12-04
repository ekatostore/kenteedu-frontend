"use client";

import { useEffect } from "react";

/**
 * Sets <html data-hydrated> once React has hydrated, so end-to-end tests can wait for the
 * page to be interactive before typing or clicking (a click before hydration would submit
 * a form the browser's way and reload the page). Rendered outside production only.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "";
  }, []);
  return null;
}
