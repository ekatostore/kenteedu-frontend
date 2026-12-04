import { describe, expect, it } from "vitest";

import { daysText, filtersFrom, searchFor } from "./filters";
import { planBadge } from "./stages";

describe("list filters in the address", () => {
  it("reads them, ignoring anything unknown", () => {
    expect(filtersFrom(new URLSearchParams("stage=new&owner=me&q=accra&page=2"))).toEqual({
      stage: "new",
      owner: "me",
      q: "accra",
      page: 2,
    });
    expect(filtersFrom(new URLSearchParams("stage=nonsense&page=-1"))).toEqual({
      stage: "all",
      owner: "",
      q: "",
      page: 1,
    });
  });

  it("writes only what isn't the default", () => {
    expect(searchFor({ stage: "all", owner: "", q: "  ", page: 1 })).toBe("");
    expect(searchFor({ stage: "demo_booked", owner: "none", q: " Kasoa ", page: 3 })).toBe(
      "?stage=demo_booked&owner=none&q=Kasoa&page=3",
    );
  });

  it("round-trips", () => {
    const filters = { stage: "approved", owner: "me", q: "St. Monica’s", page: 2 } as const;
    expect(filtersFrom(new URLSearchParams(searchFor(filters).slice(1)))).toEqual(filters);
  });
});

describe("labels", () => {
  it("writes the average time to go live", () => {
    expect(daysText(3)).toBe("3 days");
    expect(daysText(1)).toBe("1 day");
    expect(daysText(2.46)).toBe("2.5 days");
  });

  it("colours the plan badge as 02/11 does", () => {
    expect(planBadge("yearly")).toEqual({ label: "Yearly", tone: "brand" });
    expect(planBadge("term")).toEqual({ label: "Term", tone: "accent" });
    expect(planBadge("unsure")).toEqual({ label: "Not sure", tone: "neutral" });
  });
});
