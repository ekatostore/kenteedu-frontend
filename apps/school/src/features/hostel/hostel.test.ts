import { describe, expect, it } from "vitest";

import { exeatBadge, feeText, localInput, rollCount, roomsBody, weekendTimes } from "./hostel";

describe("hostel helpers", () => {
  it("shows fees", () => {
    expect(feeText("1200.00")).toBe("GH₵ 1,200");
    expect(feeText(null)).toBe("");
  });

  it("sends named rooms with at least one bed", () => {
    expect(
      roomsBody([
        { id: "", name: " Room 1 ", beds: "8" },
        { id: "x", name: "", beds: "4" },
        { id: "r2", name: "Dorm B", beds: "0" },
      ]),
    ).toEqual([
      { name: "Room 1", beds: 8 },
      { id: "r2", name: "Dorm B", beds: 1 },
    ]);
  });

  it("suggests the coming weekend", () => {
    // Thursday 3 Dec 2026, 10:00 → Friday 4 Dec 15:00 to Sunday 6 Dec 17:00.
    expect(weekendTimes(new Date(2026, 11, 3, 10, 0))).toEqual({
      leaves: "2026-12-04T15:00",
      back: "2026-12-06T17:00",
    });
    // Friday after 15:00 → next week's.
    expect(weekendTimes(new Date(2026, 11, 4, 16, 0)).leaves).toBe("2026-12-11T15:00");
    expect(localInput(new Date(2026, 0, 2, 7, 5))).toBe("2026-01-02T07:05");
  });

  it("labels exeats", () => {
    expect(exeatBadge({ status: "out", late: true }).label).toBe("Late");
    expect(exeatBadge({ status: "granted", late: false }).tone).toBe("info");
  });

  it("counts the roll call", () => {
    expect(rollCount(["present", "absent", null])).toEqual({
      marked: 2,
      present: 1,
      absent: 1,
      complete: false,
    });
  });
});
