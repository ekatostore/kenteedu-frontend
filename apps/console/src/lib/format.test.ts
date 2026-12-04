import { describe, expect, it } from "vitest";

import {
  ago,
  bytes,
  cedis,
  cedisCompact,
  clock,
  dayHeading,
  dayMonth,
  daysAgo,
  longDate,
  shortDay,
  stamp,
  toAmount,
  when,
} from "./format";

describe("money", () => {
  it("reads the API's strings", () => {
    expect(toAmount("31200.00")).toBe(31200);
    expect(toAmount(null)).toBe(0);
    expect(toAmount("oops")).toBe(0);
  });

  it("writes cedis as the designs do", () => {
    expect(cedis("31200.00")).toBe("GH₵ 31,200");
    expect(cedis("9600.5")).toBe("GH₵ 9,600.50");
    expect(cedisCompact("412000")).toBe("GH₵ 412k");
    expect(cedisCompact("148000")).toBe("GH₵ 148k");
    expect(cedisCompact("12480")).toBe("GH₵ 12.5k");
    expect(cedisCompact("1250000")).toBe("GH₵ 1.3m");
    expect(cedisCompact("950")).toBe("GH₵ 950");
  });
});

describe("dates", () => {
  it("formats calendar dates without shifting the day", () => {
    expect(longDate("2026-11-23")).toBe("Monday 23 November 2026");
    expect(dayMonth("2026-12-18")).toBe("18 Dec");
  });

  it("says when something happened", () => {
    const now = new Date(2026, 10, 23, 15, 0);
    expect(when(new Date(2026, 10, 23, 10, 20).toISOString(), now)).toBe("10:20");
    expect(when(new Date(2026, 10, 22, 18, 0).toISOString(), now)).toBe("Yest.");
    expect(when(new Date(2026, 10, 3, 9, 0).toISOString(), now)).toBe("3 Nov");
  });
});

describe("relative times", () => {
  const now = new Date(2026, 10, 29, 15, 0);
  const at = (day: number, hour: number, minute = 0) =>
    new Date(2026, 10, day, hour, minute).toISOString();

  it("says how long ago a request came in, as 02/11 does", () => {
    expect(ago(at(29, 14, 59), now)).toBe("1 min ago");
    expect(ago(new Date(2026, 10, 29, 14, 59, 40).toISOString(), now)).toBe("Just now");
    expect(ago(at(29, 14, 48), now)).toBe("12 min ago");
    expect(ago(at(29, 13, 0), now)).toBe("2 h ago");
    expect(ago(at(28, 23, 30), now)).toBe("Yesterday");
    expect(ago(at(20, 9), now)).toBe("20 Nov");
    expect(ago(new Date(2025, 11, 30, 9).toISOString(), now)).toBe("30 Dec 2025");
  });

  it("counts calendar days, not 24-hour blocks", () => {
    expect(daysAgo(at(28, 23, 59), now)).toBe(1);
    expect(daysAgo(at(29, 0, 1), now)).toBe(0);
  });

  it("heads each day's group of notifications", () => {
    expect(dayHeading(at(29, 9), now)).toBe("Today");
    expect(dayHeading(at(28, 9), now)).toBe("Yesterday");
    expect(dayHeading(at(23, 9), now)).toBe("Monday 23 November");
  });

  it("writes times and short days", () => {
    expect(clock(at(29, 9, 5))).toBe("09:05");
    expect(stamp(at(29, 12, 43), now)).toBe("Today 12:43");
    expect(stamp(at(28, 16, 20), now)).toBe("Yesterday 16:20");
    expect(shortDay("2026-11-26", now)).toBe("Thu 26 Nov");
    expect(shortDay("2027-01-08", now)).toBe("Fri 8 Jan 2027");
  });
});

describe("bytes", () => {
  it("writes database sizes", () => {
    expect(bytes(null)).toBe("—");
    expect(bytes(512)).toBe("512 bytes");
    expect(bytes(96 * 1024)).toBe("96 KB");
    expect(bytes(812 * 1024 * 1024)).toBe("812 MB");
    expect(bytes(2.4 * 1024 ** 3)).toBe("2.4 GB");
  });
});
