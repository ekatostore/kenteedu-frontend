import { createApiClient } from "@repo/api";

export const { api, apiRequest, buildUrl } = createApiClient({ baseUrl: "/api" });

export const FALLBACK_ERROR = "Something went wrong. Please try again.";
