import { describe, expect, it } from "vitest";

import {
  actionTone,
  auditFiltersFrom,
  auditQuery,
  auditSearch,
  auditWhen,
  platformCategories,
  rangeProblem,
  targetText,
} from "./filters";

describe("audit filters in the address", () => {
  it("round-trips and ignores bad dates and pages", () => {
    const filters = auditFiltersFrom(
      new URLSearchParams("q=Kasoa&who=system&category=schools&since=2026-11-01&until=nope&page=0"),
    );
    expect(filters).toEqual({
      q: "Kasoa",
      who: "system",
      category: "schools",
      since: "2026-11-01",
      until: "",
      page: 1,
    });
    expect(auditSearch({ ...filters, page: 3 })).toBe(
      "?q=Kasoa&who=system&category=schools&since=2026-11-01&page=3",
    );
    expect(auditSearch(auditFiltersFrom(new URLSearchParams()))).toBe("");
  });

  it("sends only what's set, and catches a backwards range", () => {
    const filters = auditFiltersFrom(
      new URLSearchParams("q=%20%20&since=2026-11-30&until=2026-11-01"),
    );
    expect(auditQuery(filters)).toEqual({
      q: undefined,
      who: undefined,
      category: undefined,
      since: "2026-11-30",
      until: "2026-11-01",
    });
    expect(rangeProblem(filters)).toMatch(/after/);
    expect(rangeProblem({ since: "2026-11-01", until: "2026-11-01" })).toBeNull();
  });
});

describe("how events read", () => {
  it("leaves school-only categories out of the platform filter", () => {
    expect(
      platformCategories([
        { key: "team", label: "Team" },
        { key: "attendance", label: "Attendance" },
        { key: "payments", label: "Payments" },
      ]).map((category) => category.key),
    ).toEqual(["team", "payments"]);
  });

  it("colours actions like 02/17", () => {
    expect(actionTone({ action: "school.provisioned", category: "created" })).toBe("success");
    expect(actionTone({ action: "school.read_only", category: "schools" })).toBe("danger");
    expect(actionTone({ action: "school.migration_failed", category: "databases" })).toBe("danger");
    expect(actionTone({ action: "staff.unlocked", category: "team" })).toBe("neutral");
    expect(actionTone({ action: "billing.payment_recorded", category: "payments" })).toBe("info");
    expect(actionTone({ action: "school.migration_rollout", category: "databases" })).toBe(
      "warning",
    );
  });

  it("names the target's kind when it helps", () => {
    expect(
      targetText({ target_type: "tenancy.school", target_label: "Kasoa Heights School" }),
    ).toBe("School · Kasoa Heights School");
    expect(
      targetText({ target_type: "console.platformsettings", target_label: "Platform settings" }),
    ).toBe("Platform settings");
    expect(targetText({ target_type: "", target_label: "" })).toBe("—");
  });

  it("shows the year only when it isn't this year", () => {
    const now = new Date(2026, 10, 25, 12, 0);
    expect(auditWhen(new Date(2026, 10, 25, 10, 42).toISOString(), now)).toBe("25 Nov 10:42");
    expect(auditWhen(new Date(2025, 0, 3, 9, 5).toISOString(), now)).toBe("3 Jan 2025 09:05");
  });
});
