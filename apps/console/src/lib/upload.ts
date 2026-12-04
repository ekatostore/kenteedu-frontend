import { ApiError, NETWORK_ERROR_MESSAGE, TIMEOUT_MESSAGE, toApiError } from "@repo/api";
import type { ZodType } from "zod";

import { buildUrl } from "@/lib/api";

const TIMEOUT_MS = 60_000;

function csrfToken(): string | undefined {
  const entry = document.cookie.split("; ").find((row) => row.startsWith("csrftoken="));
  return entry ? decodeURIComponent(entry.slice("csrftoken=".length)) : undefined;
}

/**
 * POST a form with a file in it (a proof of payment). The browser sets the multipart
 * boundary itself, so no Content-Type is given. Errors come back as ApiError, like the
 * rest of the API client.
 */
export async function postForm<T>(path: string, form: FormData, schema: ZodType<T>): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  const token = csrfToken();
  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      method: "POST",
      body: form,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(token ? { "X-CSRFToken": token } : {}) },
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = controller.signal.aborted;
    throw new ApiError({
      status: 0,
      code: timedOut ? "timeout" : "network_error",
      message: timedOut ? TIMEOUT_MESSAGE : NETWORK_ERROR_MESSAGE,
      cause: error,
    });
  } finally {
    window.clearTimeout(timer);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  if (!response.ok) throw toApiError(response.status, body);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError({
      status: response.status,
      code: "invalid_response",
      message: "The server sent an unexpected response.",
      cause: parsed.error,
    });
  }
  return parsed.data;
}
