import { describe, expect, it } from "vitest";

import { activeHref, navigation, visibleNavigation } from "./navigation";

describe("visibleNavigation", () => {
  it("shows a Billing role only what it can open", () => {
    const billing = new Set(["overview.view", "onboarding.view", "team.view", "billing.view"]);
    const sections = visibleNavigation((permission) => billing.has(permission));
    expect(sections.map((section) => section.label)).toEqual([
      null,
      "Onboarding",
      "Billing",
      "Platform",
    ]);
    const labels = sections.flatMap((section) => section.items.map((item) => item.label));
    expect(labels).not.toContain("Schools");
    expect(labels).toContain("Notifications");
  });
});

describe("activeHref", () => {
  it("prefers the most specific link", () => {
    expect(activeHref("/schools/new", navigation)).toBe("/schools/new");
    expect(activeHref("/schools/3f2a", navigation)).toBe("/schools");
    expect(activeHref("/billing/invoices/KE-2026-0315", navigation)).toBe("/billing/invoices");
    expect(activeHref("/", navigation)).toBe("/");
    expect(activeHref("/backups/restores/9b1c", navigation)).toBe("/backups");
    expect(activeHref("/team/x", navigation)).toBeNull();
  });
});
