import { isProduction } from "@/config/env";

export function devMockMode(): string | null {
  if (isProduction || typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("mock");
}

export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    });
  });
}
