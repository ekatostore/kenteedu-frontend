import { ApiError, NETWORK_ERROR_MESSAGE, toApiError, type QueryParams } from "@repo/api";

import { buildUrl } from "@/lib/api";

/** 'attachment; filename="join-requests-2026-11-29.csv"' → "join-requests-2026-11-29.csv". */
export function filenameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const star = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // fall through to the plain name
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain?.[1]?.trim() ?? null;
}

/**
 * Download a file (a CSV export) from the API and save it. Errors come back as ApiError, so
 * "Narrow the filters…" can be shown instead of a page of JSON.
 */
export async function downloadFile(
  path: string,
  query: QueryParams | undefined,
  fallbackName: string,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      credentials: "same-origin",
      headers: { Accept: "text/csv, application/json" },
    });
  } catch (error) {
    throw new ApiError({
      status: 0,
      code: "network_error",
      message: NETWORK_ERROR_MESSAGE,
      cause: error,
    });
  }
  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    throw toApiError(response.status, body);
  }
  const blob = await response.blob();
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filenameFrom(response.headers.get("content-disposition")) ?? fallbackName;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start saving before the address is released.
  window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
}
