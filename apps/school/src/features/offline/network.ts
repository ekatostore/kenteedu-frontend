"use client";

import { ApiError } from "@repo/api";
import { useSyncExternalStore } from "react";

/** The request never reached the API (no connection, or it timed out on the way). */
export function isOfflineError(error: unknown): boolean {
  return error instanceof ApiError && (error.code === "network_error" || error.code === "timeout");
}

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/** What the browser believes. It can say "online" on a dead connection, so requests that
 * fail with a network error are treated as offline too (isOfflineError). */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}
