import type { ZodType } from "zod";

import { env } from "@/config/env";

import { ApiError, NETWORK_ERROR_MESSAGE, TIMEOUT_MESSAGE, toApiError } from "./errors";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface ApiRequestOptions<TResponse> {
  method?: HttpMethod;
  /** Serialised as JSON. */
  body?: unknown;
  query?: QueryParams;
  headers?: Record<string, string>;
  /** Caller cancellation (e.g. from TanStack Query). Aborts propagate untouched. */
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Validates the response at runtime; the return type is inferred from it. */
  schema?: ZodType<TResponse>;
  /** Override the base URL (tests, or a school-specific API host later). */
  baseUrl?: string;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const UNSAFE_METHODS: ReadonlySet<HttpMethod> = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function buildUrl(
  path: string,
  query?: QueryParams,
  baseUrl: string = env.NEXT_PUBLIC_API_URL,
): URL {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const url = new URL(path.replace(/^\/+/, ""), base);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
  }

  return url;
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const entry = document.cookie.split("; ").find((row) => row.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : undefined;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) return undefined;

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return (await response.json()) as unknown;

  const text = await response.text();
  return text.length > 0 ? text : undefined;
}

/**
 * Typed fetch wrapper for the Django API.
 *
 * Throws {@link ApiError} for HTTP errors, timeouts, network failures and
 * responses that fail `schema` validation.
 */
export async function apiRequest<TResponse = unknown>(
  path: string,
  options: ApiRequestOptions<TResponse> = {},
): Promise<TResponse> {
  const {
    method = "GET",
    body,
    query,
    headers,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    schema,
    baseUrl,
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, timeoutMs);
  const forwardAbort = () => controller.abort(signal?.reason);

  if (signal?.aborted) forwardAbort();
  else signal?.addEventListener("abort", forwardAbort, { once: true });

  const requestHeaders: Record<string, string> = { Accept: "application/json", ...headers };
  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";

  if (UNSAFE_METHODS.has(method)) {
    // TODO(backend): confirm the auth strategy with the Django API. With session
    // auth, Django requires the CSRF token on every unsafe request.
    const csrfToken = readCookie("csrftoken");
    if (csrfToken) requestHeaders["X-CSRFToken"] = csrfToken;
  }

  try {
    let response: Response;
    try {
      response = await fetch(buildUrl(path, query, baseUrl), {
        method,
        headers: requestHeaders,
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: "include",
        signal: controller.signal,
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      if (controller.signal.aborted) {
        throw new ApiError({ status: 0, code: "timeout", message: TIMEOUT_MESSAGE, cause: error });
      }
      throw new ApiError({
        status: 0,
        code: "network_error",
        message: NETWORK_ERROR_MESSAGE,
        cause: error,
      });
    }

    let data: unknown;
    try {
      data = await readBody(response);
    } catch (error) {
      throw new ApiError({
        status: response.status,
        code: "invalid_response",
        message: "The server sent a response we couldn’t read.",
        cause: error,
      });
    }

    if (!response.ok) throw toApiError(response.status, data);
    if (!schema) return data as TResponse;

    const result = schema.safeParse(data);
    if (!result.success) {
      throw new ApiError({
        status: response.status,
        code: "invalid_response",
        message: "The server sent an unexpected response.",
        cause: result.error,
      });
    }
    return result.data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }
}

type ReadOptions<T> = Omit<ApiRequestOptions<T>, "method" | "body">;

/** Convenience verbs. Prefer passing a `schema` so responses are validated. */
export const api = {
  get: <T>(path: string, options?: ReadOptions<T>) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: ReadOptions<T>) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: ReadOptions<T>) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: ReadOptions<T>) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: ReadOptions<T>) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
