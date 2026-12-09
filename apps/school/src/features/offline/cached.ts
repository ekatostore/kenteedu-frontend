"use client";

import { isOfflineError } from "./network";
import { recall, remember } from "./store";

export async function offlineFirst<T>(
  key: string,
  fetcher: () => Promise<T>,
  fallback?: () => Promise<T | undefined>,
): Promise<T> {
  try {
    const fresh = await fetcher();
    void remember(key, fresh);
    return fresh;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const saved = await recall<T>(key);
    if (saved) return saved.value;
    const built = await fallback?.();
    if (built !== undefined) return built;
    throw error;
  }
}
