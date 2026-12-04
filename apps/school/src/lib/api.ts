import { createApiClient } from "@repo/api";

/**
 * The school app calls /api on the school's own address; next.config.ts forwards it to the
 * Django API, which finds the school from that address. Paths are relative to /api,
 * e.g. "v1/me/".
 */
export const { api, apiRequest, buildUrl } = createApiClient({ baseUrl: "/api" });

export const FALLBACK_ERROR = "Something went wrong. Please try again.";
