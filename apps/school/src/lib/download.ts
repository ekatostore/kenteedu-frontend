import { ApiError, NETWORK_ERROR_MESSAGE, toApiError, type QueryParams } from "@repo/api";

import { buildUrl } from "@/lib/api";

export function filenameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const star = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {}
  }
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain?.[1]?.trim() ?? null;
}

interface FetchedFile {
  blob: Blob;
  name: string | null;
  headers: Headers;
}

export async function fetchFile(
  path: string,
  query: QueryParams | undefined,
  accept = "text/csv, application/json",
): Promise<FetchedFile> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      credentials: "same-origin",
      headers: { Accept: accept },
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
  return {
    blob: await response.blob(),
    name: filenameFrom(response.headers.get("content-disposition")),
    headers: response.headers,
  };
}

export async function downloadFile(
  path: string,
  query: QueryParams | undefined,
  fallbackName: string,
  accept?: string,
): Promise<void> {
  const file = await fetchFile(path, query, accept);
  save(file.blob, file.name ?? fallbackName);
}

function save(blob: Blob, name: string): void {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

export async function openFile(
  path: string,
  query: QueryParams | undefined,
  accept: string,
): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const file = await fetchFile(path, query, accept);
    if (file.blob.type.split(";")[0]?.trim() !== "application/pdf") {
      tab?.close();
      save(file.blob, file.name ?? "download");
      return;
    }
    const href = URL.createObjectURL(file.blob);
    if (tab) tab.location.href = href;
    else window.location.href = href;
    window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
