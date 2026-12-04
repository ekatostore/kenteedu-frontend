import { describe, expect, it } from "vitest";

import { fareText, isoDay, registerCount, stopsBody, tripNow } from "./transport";

describe("transport helpers", () => {
  it("opens the morning trip before noon", () => {
    expect(tripNow(new Date(2026, 11, 3, 6, 30))).toBe("morning");
    expect(tripNow(new Date(2026, 11, 3, 15, 0))).toBe("afternoon");
  });

  it("shows fares", () => {
    expect(fareText("450.00")).toBe("GH₵ 450");
    expect(fareText(null)).toBe("");
  });

  it("sends named stops in order with times or null", () => {
    expect(
      stopsBody([
        { id: "", name: " Kasoa ", pickup_at: "06:30", dropoff_at: "" },
        { id: "x", name: "", pickup_at: "", dropoff_at: "" },
        { id: "s2", name: "Barrier", pickup_at: "", dropoff_at: "15:25" },
      ]),
    ).toEqual([
      { name: "Kasoa", pickup_at: "06:30", dropoff_at: null },
      { id: "s2", name: "Barrier", pickup_at: null, dropoff_at: "15:25" },
    ]);
  });

  it("writes local dates", () => {
    expect(isoDay(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });

  it("counts the register", () => {
    expect(registerCount([true, false, null])).toEqual({ marked: 2, boarded: 1, complete: false });
    expect(registerCount([true, true])).toEqual({ marked: 2, boarded: 2, complete: true });
  });
});
