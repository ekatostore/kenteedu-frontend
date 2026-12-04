import { describe, expect, it } from "vitest";

import { listFiltersFrom, listSearch, monthRange } from "./filters";
import { invoiceTone, renewalTone, subscriptionTone } from "./statuses";

describe("billing list filters", () => {
  it("round-trip through the address", () => {
    const filters = listFiltersFrom(
      new URLSearchParams("q=kumasi&plan=term&status=overdue&page=2&school=abc"),
    );
    expect(filters).toEqual({
      q: "kumasi",
      plan: "term",
      status: "overdue",
      school: "abc",
      method: "",
      page: 2,
    });
    expect(listSearch(filters)).toBe("?q=kumasi&plan=term&status=overdue&school=abc&page=2");
    expect(listSearch(listFiltersFrom(new URLSearchParams("page=-3")))).toBe("");
  });

  it("works out calendar months", () => {
    expect(monthRange("2026-11-29")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(monthRange("2026-11-29", 1)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(monthRange("2026-12-05", 2)).toEqual({ from: "2027-02-01", to: "2027-02-28" });
    expect(monthRange("2026-01-15", -1)).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });
});

describe("badge colours", () => {
  it("colour invoices, renewals and subscriptions", () => {
    expect(invoiceTone("overdue_read_only")).toBe("danger");
    expect(invoiceTone("paid")).toBe("success");
    expect(invoiceTone("void")).toBe("neutral");
    expect(renewalTone("due_soon")).toBe("warning");
    expect(subscriptionTone("active", "")).toBe("success");
    expect(subscriptionTone("active", "lock")).toBe("danger");
  });
});
