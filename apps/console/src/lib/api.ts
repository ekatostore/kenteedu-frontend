import { createApiClient } from "@repo/api";

/**
 * The console calls /api on its own address; next.config.ts forwards it to the Django API.
 * Paths are relative to /api, e.g. "v1/console/auth/me/".
 */
export const { api, apiRequest, buildUrl } = createApiClient({ baseUrl: "/api" });

export const CONSOLE = "v1/console";
