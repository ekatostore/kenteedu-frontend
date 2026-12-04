import { describe, expect, it } from "vitest";

import { consolePath } from "./api";
import { badEmail, emailList, groupByDay } from "./group";

describe("groupByDay", () => {
  it("keeps the order and starts a new group each day", () => {
    const now = new Date(2026, 10, 29, 15, 0);
    const item = (day: number, hour: number) => ({
      id: `${day}-${hour}`,
      created_at: new Date(2026, 10, day, hour).toISOString(),
    });
    const groups = groupByDay([item(29, 12), item(29, 9), item(28, 16), item(23, 9)], now);
    expect(groups.map((group) => group.heading)).toEqual([
      "Today",
      "Yesterday",
      "Monday 23 November",
    ]);
    expect(groups[0]?.items.map((entry) => entry.id)).toEqual(["29-12", "29-9"]);
  });
});

describe("consolePath", () => {
  it("keeps console paths and reduces full addresses to their path", () => {
    expect(consolePath("/onboarding/requests/abc")).toBe("/onboarding/requests/abc");
    expect(consolePath("https://console.kenteedu.com/billing/invoices/KE-2026-0315")).toBe(
      "/billing/invoices/KE-2026-0315",
    );
  });

  it("refuses anything that isn't a web address", () => {
    expect(consolePath("")).toBeNull();
    expect(consolePath("//evil.example/path")).toBeNull();
    expect(consolePath("javascript:alert(1)")).toBeNull();
    expect(consolePath("not a link")).toBeNull();
  });
});

describe("also-email addresses", () => {
  it("splits on commas, spaces and new lines", () => {
    expect(emailList(" a@kenteedu.com, b@kenteedu.com\nc@kenteedu.com ;")).toEqual([
      "a@kenteedu.com",
      "b@kenteedu.com",
      "c@kenteedu.com",
    ]);
    expect(emailList("   ")).toEqual([]);
  });

  it("points out the first one that isn't an address", () => {
    expect(badEmail(["a@kenteedu.com", "onboarding@"])).toBe("onboarding@");
    expect(badEmail(["a@kenteedu.com"])).toBeNull();
  });
});
