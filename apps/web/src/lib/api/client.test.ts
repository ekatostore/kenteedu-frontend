// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { apiRequest, buildUrl } from "./client";
import { ApiError } from "./errors";

const BASE = "https://api.test/api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockFetch(implementation: (url: URL, init: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("buildUrl", () => {
  it("joins the base URL and path and drops empty query values", () => {
    const url = buildUrl("/v1/schools/lookup/", { q: "north", page: 2, empty: undefined }, BASE);
    expect(url.toString()).toBe("https://api.test/api/v1/schools/lookup/?q=north&page=2");
  });
});

describe("apiRequest", () => {
  it("sends a JSON body and returns the validated response", async () => {
    const fetchMock = mockFetch(() => Promise.resolve(jsonResponse({ id: 7 }, 201)));

    const result = await apiRequest("v1/onboarding/requests/", {
      method: "POST",
      body: { schoolName: "Accra Grace Academy" },
      schema: z.object({ id: z.number() }),
      baseUrl: BASE,
    });

    expect(result).toEqual({ id: 7 });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.body).toBe(JSON.stringify({ schoolName: "Accra Grace Academy" }));
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("returns undefined for 204 No Content", async () => {
    mockFetch(() => Promise.resolve(new Response(null, { status: 204 })));
    await expect(apiRequest("v1/thing/", { method: "DELETE", baseUrl: BASE })).resolves.toBe(
      undefined,
    );
  });

  it("turns Django REST Framework validation errors into field errors", async () => {
    mockFetch(() =>
      Promise.resolve(
        jsonResponse(
          {
            email: ["Enter a valid email address."],
            non_field_errors: ["This school has already requested to join."],
          },
          400,
        ),
      ),
    );

    await expect(
      apiRequest("v1/x/", { method: "POST", body: {}, baseUrl: BASE }),
    ).rejects.toMatchObject({
      status: 400,
      message: "This school has already requested to join.",
      fieldErrors: { email: ["Enter a valid email address."] },
    });
  });

  it("flattens nested serializer errors into dotted paths", async () => {
    mockFetch(() => Promise.resolve(jsonResponse({ contact: { email: ["Already used."] } }, 400)));
    await expect(
      apiRequest("v1/x/", { method: "POST", body: {}, baseUrl: BASE }),
    ).rejects.toMatchObject({
      fieldErrors: { "contact.email": ["Already used."] },
    });
  });

  it("reads fields named code or detail from field_errors", async () => {
    mockFetch(() =>
      Promise.resolve(
        jsonResponse(
          {
            code: "code_taken",
            detail: "MTH is already used.",
            field_errors: { code: ["Taken."] },
          },
          409,
        ),
      ),
    );
    await expect(
      apiRequest("v1/x/", { method: "POST", body: {}, baseUrl: BASE }),
    ).rejects.toMatchObject({
      code: "code_taken",
      message: "MTH is already used.",
      fieldErrors: { code: ["Taken."] },
    });
  });

  it("never shows a non-JSON error page to the user", async () => {
    mockFetch(() => Promise.resolve(new Response("<html>Bad gateway</html>", { status: 502 })));
    const error = await apiRequest("v1/x/", { baseUrl: BASE }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).not.toContain("<html>");
    expect((error as ApiError).isServerError).toBe(true);
  });

  it("reports network failures as a network error", async () => {
    mockFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(apiRequest("v1/x/", { baseUrl: BASE })).rejects.toMatchObject({
      status: 0,
      code: "network_error",
    });
  });

  it("rejects an unexpected response shape", async () => {
    mockFetch(() => Promise.resolve(jsonResponse({ id: "not-a-number" })));
    await expect(
      apiRequest("v1/x/", { schema: z.object({ id: z.number() }), baseUrl: BASE }),
    ).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("times out slow requests", async () => {
    vi.useFakeTimers();
    try {
      mockFetch(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => {
              reject(init.signal?.reason as Error);
            });
          }),
      );

      const assertion = expect(
        apiRequest("v1/slow/", { timeoutMs: 1_000, baseUrl: BASE }),
      ).rejects.toMatchObject({ status: 0, code: "timeout" });
      await vi.advanceTimersByTimeAsync(1_000);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });

  it("lets caller cancellation propagate untouched", async () => {
    mockFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );

    const controller = new AbortController();
    const request = apiRequest("v1/x/", { signal: controller.signal, baseUrl: BASE });
    controller.abort();

    const error = await request.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(ApiError);
    expect((error as DOMException).name).toBe("AbortError");
  });
});
