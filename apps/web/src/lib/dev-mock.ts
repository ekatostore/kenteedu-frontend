import { isProduction } from "@/config/env";

/**
 * Dev/preview helper for stubbed API calls: add ?mock=<mode> to the page URL to force a
 * failure path (e.g. ?mock=error). Always null in production.
 */
export function devMockMode(): string | null {
  if (isProduction || typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("mock");
}

/** Wait, simulating network latency in stubs. Rejects if the signal aborts. */
export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    });
  });
}
