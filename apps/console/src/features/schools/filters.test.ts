import { describe, expect, it } from "vitest";

import { schoolFiltersFrom, schoolSearch } from "./filters";
import { planBadge } from "./statuses";

describe("school list filters", () => {
  it("reads the address, ignoring anything unknown", () => {
    expect(
      schoolFiltersFrom(
        new URLSearchParams("q=tema&plan=yearly&status=read_only&region=Volta&page=2"),
      ),
    ).toEqual({ q: "tema", plan: "yearly", status: "read_only", region: "Volta", page: 2 });
    expect(schoolFiltersFrom(new URLSearchParams("plan=gold&status=x&region=Mars"))).toEqual({
      q: "",
      plan: "",
      status: "",
      region: "",
      page: 1,
    });
  });

  it("writes only what isn't the default", () => {
    expect(schoolSearch({ q: " ", plan: "", status: "", region: "", page: 1 })).toBe("");
    expect(
      schoolSearch({ q: "kasoa", plan: "term", status: "trial", region: "Central", page: 3 }),
    ).toBe("?q=kasoa&plan=term&status=trial&region=Central&page=3");
  });

  it("colours the plan badge", () => {
    expect(planBadge("Yearly plan")).toEqual({ label: "Yearly", tone: "brand" });
    expect(planBadge("Term plan")).toEqual({ label: "Term", tone: "accent" });
    expect(planBadge(null)).toBeNull();
  });
});
