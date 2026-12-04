import { describe, expect, it } from "vitest";

import type { Preference } from "./api";
import { byDay, chipQuery, internalLink, preferenceChanges } from "./notifications";

const row = (event: string, sms = false): Preference => ({
  event,
  label: event,
  category: "attendance",
  category_label: "Attendance",
  in_app: true,
  sms,
  email: false,
  push: true,
  locked: [],
});

describe("notifications", () => {
  it("turns a chip into the API's filter", () => {
    expect(chipQuery("unread")).toEqual({ filter: "unread" });
    expect(chipQuery("fees")).toEqual({ category: "fees" });
    expect(chipQuery("all")).toEqual({});
  });

  it("groups by day in order", () => {
    const items = [{ created_at: "a" }, { created_at: "a" }, { created_at: "b" }];
    expect(
      byDay(items, (value) => value).map((group) => [group.heading, group.items.length]),
    ).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
  });

  it("sends only the changed preferences", () => {
    const saved = [row("student_absent"), row("payment_received", true)];
    expect(
      preferenceChanges(saved, {
        student_absent: { in_app: true, sms: true, email: false, push: true },
        payment_received: { in_app: true, sms: true, email: false, push: true },
      }),
    ).toEqual([{ event: "student_absent", in_app: true, sms: true, email: false, push: true }]);
    expect(
      preferenceChanges(saved, {
        payment_received: { in_app: true, sms: true, email: false, push: false },
      }),
    ).toEqual([{ event: "payment_received", in_app: true, sms: true, email: false, push: false }]);
  });

  it("follows only links on this site", () => {
    expect(internalLink("/exams/approval")).toBe(true);
    expect(internalLink("//evil.example")).toBe(false);
    expect(internalLink("https://evil.example")).toBe(false);
  });
});
