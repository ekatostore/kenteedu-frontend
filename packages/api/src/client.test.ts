import { afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "./client";

afterEach(() => {
  document.cookie = "csrftoken=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
});

describe("createApiClient", () => {
  it("reads a path base ('/api') against the site's own origin", () => {
    const { buildUrl } = createApiClient({ baseUrl: "/api" });
    expect(buildUrl("v1/console/auth/me/").toString()).toBe(
      `${window.location.origin}/api/v1/console/auth/me/`,
    );
  });

  it("keeps an absolute base as it is", () => {
    const { buildUrl } = createApiClient({ baseUrl: "https://api.test/api" });
    expect(buildUrl("/v1/schools/lookup/", { q: "north" }).toString()).toBe(
      "https://api.test/api/v1/schools/lookup/?q=north",
    );
  });

  it("sends the CSRF cookie on unsafe requests only", async () => {
    document.cookie = "csrftoken=abc123";
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    const { api } = createApiClient({ baseUrl: "/api" });

    await api.post("v1/console/auth/sign-out/");
    await api.get("v1/console/auth/me/");

    const [, post] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    const [, get] = fetchMock.mock.calls[1] as unknown as [URL, RequestInit];
    expect(post.headers).toMatchObject({ "X-CSRFToken": "abc123" });
    expect(get.headers).not.toHaveProperty("X-CSRFToken");
    expect(post.credentials).toBe("same-origin");
  });
});

describe("isSessionEnded", () => {
  it("knows the API's signed-out answers", async () => {
    const { isSessionEnded } = await import("./query");
    const { ApiError } = await import("./errors");
    const ended = new ApiError({ status: 403, code: "session_ended", message: "Sign in again." });
    const denied = new ApiError({ status: 403, code: "permission_denied", message: "No." });
    expect(isSessionEnded(ended)).toBe(true);
    expect(isSessionEnded(denied)).toBe(false);
  });
});
