"use client";

import { ApiError } from "@repo/api";
import { useSyncExternalStore } from "react";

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

export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}
