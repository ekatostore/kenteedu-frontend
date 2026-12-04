"use client";

import { isOfflineError } from "./network";
import { recall, remember } from "./store";

/**
 * A query that also opens offline: the API's answer is kept on the device, and used when the
 * API can't be reached. `fallback` builds something when nothing was kept (a blank register
 * from the class list).
 */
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
