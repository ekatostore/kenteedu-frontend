import { createApiClient } from "@repo/api";

import { env } from "@/config/env";

export type { ApiRequestOptions, HttpMethod, QueryParams } from "@repo/api";

/** The marketing site calls the platform API directly (NEXT_PUBLIC_API_URL). */
export const { api, apiRequest, buildUrl } = createApiClient({
  baseUrl: env.NEXT_PUBLIC_API_URL,
});
