// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  addDays,
  formatGhanaPhone,
  formatLongDate,
  isGhanaPhone,
  isWeekend,
  regions,
  todayInGhana,
  toE164GhanaPhone,
} from "./ghana";

describe("Ghana phone numbers", () => {
  it.each(["024 813 5520", "0248135520", "+233 24 813 5520", "233248135520", "(030) 123-4567"])(
    "accepts %s",
    (input) => {
      expect(isGhanaPhone(input)).toBe(true);
    },
  );

  it.each(["12345", "0848135520", "024813552", "+44 20 7946 0958", ""])("rejects %s", (input) => {
    expect(isGhanaPhone(input)).toBe(false);
  });

  it("normalises to E.164 and back to the local format", () => {
    const e164 = toE164GhanaPhone("024 813 5520");
    expect(e164).toBe("+233248135520");
    expect(formatGhanaPhone(e164 ?? "")).toBe("024 813 5520");
  });
});

describe("dates", () => {
  it("uses Ghana's calendar day", () => {
    expect(todayInGhana(new Date("2026-11-25T23:30:00Z"))).toBe("2026-11-25");
  });

  it("adds days and spots weekends", () => {
    expect(addDays("2026-11-27", 1)).toBe("2026-11-28");
    expect(isWeekend("2026-11-28")).toBe(true); // Saturday
    expect(isWeekend("2026-11-26")).toBe(false); // Thursday
  });

  it("formats dates the way the design shows them", () => {
    expect(formatLongDate("2026-11-26")).toBe("Thursday 26 November");
  });
});

it("lists all 16 regions", () => {
  expect(regions).toHaveLength(16);
});
