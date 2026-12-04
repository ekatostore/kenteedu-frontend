import { describe, expect, it } from "vitest";

import {
  actionLink,
  calendarLine,
  dateTile,
  hm,
  lessonBadge,
  ordinalPosition,
  percent,
  share,
} from "./widgets";

describe("dashboard wording", () => {
  it("formats times, dates and calendar lines", () => {
    expect(hm("08:00:00")).toBe("08:00");
    expect(hm(null)).toBe("");
    expect(dateTile("2026-11-27")).toEqual({ month: "NOV", day: "27" });
    expect(
      calendarLine({ date: "2026-11-27", time: "10:00:00", location: "Main Hall", detail: "" }),
    ).toBe("Fri · Main Hall · 10:00");
    expect(
      calendarLine({ date: "2026-12-01", time: null, location: "", detail: "All classes" }),
    ).toBe("Tue · All classes");
  });

  it("writes rates, positions and progress", () => {
    expect(percent(96.4)).toBe("96.4%");
    expect(percent(97)).toBe("97%");
    expect(percent(null)).toBe("—");
    expect(ordinalPosition("3 of 38")).toBe("3rd of 38");
    expect(ordinalPosition("1 of 40")).toBe("1st of 40");
    expect(ordinalPosition("12 of 40")).toBe("12th of 40");
    expect(ordinalPosition("22 of 40")).toBe("22nd of 40");
    expect(ordinalPosition(null)).toBe(null);
    expect(share(18, 40)).toBe(45);
    expect(share(3, 0)).toBe(0);
  });

  it("labels lessons and header buttons", () => {
    expect(lessonBadge("attendance_taken").label).toBe("Attendance taken");
    expect(lessonBadge("now").tone).toBe("accent");
    expect(actionLink("take_attendance", { id: "c1", name: "JHS 2A" })).toEqual({
      label: "Take attendance · JHS 2A",
      href: "/attendance?class=c1",
    });
    expect(actionLink("new_admission")?.href).toBe("/students/new");
    expect(actionLink("unknown")).toBe(null);
  });
});
