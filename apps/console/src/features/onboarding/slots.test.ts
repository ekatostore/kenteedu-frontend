import { describe, expect, it } from "vitest";

import {
  dateProblem,
  endTime,
  firstBookableDay,
  ghanaToday,
  isWorkingDay,
  slotsFor,
} from "./slots";

// Monday 30 November 2026, 09:10 in Ghana (GMT).
const monday = new Date(Date.UTC(2026, 10, 30, 9, 10));

describe("demo days", () => {
  it("knows working days", () => {
    expect(isWorkingDay("2026-11-30")).toBe(true);
    expect(isWorkingDay("2026-12-05")).toBe(false);
    expect(isWorkingDay("2026-12-06")).toBe(false);
  });

  it("starts on today while there's time left, otherwise the next working day", () => {
    expect(firstBookableDay(monday)).toBe("2026-11-30");
    expect(firstBookableDay(new Date(Date.UTC(2026, 10, 30, 16, 45)))).toBe("2026-12-01");
    expect(firstBookableDay(new Date(Date.UTC(2026, 11, 4, 18, 0)))).toBe("2026-12-07");
    expect(firstBookableDay(new Date(Date.UTC(2026, 11, 5, 10, 0)))).toBe("2026-12-07");
  });

  it("explains a date the API would refuse", () => {
    expect(ghanaToday(monday)).toBe("2026-11-30");
    expect(dateProblem("2026-11-27", monday)).toBe("Choose today or a later date.");
    expect(dateProblem("2026-12-05", monday)).toMatch(/working days/);
    expect(dateProblem("2027-04-01", monday)).toBe("Choose a date in the next 3 months.");
    expect(dateProblem("", monday)).toBe("Choose a date.");
    expect(dateProblem("2026-12-01", monday)).toBeNull();
  });
});

describe("slotsFor", () => {
  it("offers half-hour starts that finish by 17:00", () => {
    const slots = slotsFor("2026-12-01", 60, [], monday);
    expect(slots[0]).toEqual({ time: "08:00", period: "morning", state: "free" });
    expect(slots.at(-1)?.time).toBe("16:00");
    expect(slots.find((slot) => slot.time === "12:00")?.period).toBe("afternoon");
  });

  it("crosses out times that have passed and times the host is busy", () => {
    const booked = [{ starts_at: "2026-11-30T10:00:00Z", ends_at: "2026-11-30T10:45:00Z" }];
    const slots = slotsFor("2026-11-30", 30, booked, monday);
    const state = (time: string) => slots.find((slot) => slot.time === time)?.state;
    expect(state("09:00")).toBe("past");
    expect(state("09:30")).toBe("free");
    expect(state("10:00")).toBe("booked");
    expect(state("10:30")).toBe("booked");
    expect(state("11:00")).toBe("free");
  });

  it("works out when a demo ends", () => {
    expect(endTime("08:30", 45)).toBe("09:15");
    expect(endTime("16:00", 60)).toBe("17:00");
  });
});
