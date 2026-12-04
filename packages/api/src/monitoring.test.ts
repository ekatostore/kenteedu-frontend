import { describe, expect, it } from "vitest";

import { scrubEvent, scrubUrl, sentryOptions, sentryOrigin } from "./monitoring";

describe("monitoring", () => {
  it("cuts one-time tokens out of addresses", () => {
    expect(scrubUrl("/reset-password?token=abc&next=/x")).toBe(
      "/reset-password?token=[removed]&next=/x",
    );
    expect(scrubUrl("/support/enter?ticket=t1")).toBe("/support/enter?ticket=[removed]");
    expect(scrubUrl("/students?q=ama")).toBe("/students?q=ama");
  });

  it("drops what's personal", () => {
    const event = scrubEvent({
      request: { url: "https://x.test/accept-invitation?token=s", cookies: "a=b", data: "{}" },
      user: { ip_address: "1.2.3.4" },
      breadcrumbs: [{ data: { url: "/setup?token=z" } }],
    });
    expect(event.request?.url).toBe("https://x.test/accept-invitation?token=[removed]");
    expect(event.request?.cookies).toBe(undefined);
    expect(event.user).toBe(undefined);
    expect(event.breadcrumbs?.[0]?.data?.url).toBe("/setup?token=[removed]");
  });

  it("finds where errors go", () => {
    expect(sentryOrigin("https://k@o1.ingest.de.sentry.io/2")).toBe(
      "https://o1.ingest.de.sentry.io",
    );
    expect(sentryOrigin(undefined)).toBe("");
    expect(sentryOrigin("not a dsn")).toBe("");
  });

  it("stays off without a DSN", () => {
    const off = sentryOptions({
      app: "school",
      dsn: undefined,
      environment: "production",
      release: undefined,
    });
    expect(off.enabled).toBe(false);
    const on = sentryOptions({
      app: "console",
      dsn: "https://k@o1.ingest.sentry.io/2",
      environment: "preview",
      release: "abc",
    });
    expect(on.enabled).toBe(true);
    expect(on.sendDefaultPii).toBe(false);
    expect(on.initialScope.tags.app).toBe("console");
    expect(on.beforeBreadcrumb({ data: { to: "/x?code=1" } }).data?.to).toBe("/x?code=[removed]");
  });
});
