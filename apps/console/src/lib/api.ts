import { createApiClient } from "@repo/api";

export const { api, apiRequest, buildUrl } = createApiClient({ baseUrl: "/api" });

export const CONSOLE = "v1/console";
