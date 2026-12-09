import { createApiClient } from "@repo/api";

import { env } from "@/config/env";

export type { ApiRequestOptions, HttpMethod, QueryParams } from "@repo/api";

export const { api, apiRequest, buildUrl } = createApiClient({
  baseUrl: env.NEXT_PUBLIC_API_URL,
});
