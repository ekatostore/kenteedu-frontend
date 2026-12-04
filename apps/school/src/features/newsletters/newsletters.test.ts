import { describe, expect, it } from "vitest";

import {
  audienceProblem,
  defaultSchedule,
  EMPTY_AUDIENCE,
  narrowed,
  reachLine,
  rowDate,
  saveBody,
  toggle,
  valuesFrom,
} from "./newsletters";

describe("newsletters", () => {
  it("starts a new one with a heading and text, to parents", () => {
    const values = valuesFrom(null, "campus-1");
    expect(values.blocks.map((block) => block.type)).toEqual(["heading", "text"]);
    expect(values.audience).toEqual({ ...EMPTY_AUDIENCE, campus: "campus-1" });
    expect(saveBody({ ...values, subject: "  Hi  " }).subject).toBe("Hi");
  });

  it("says who it goes to", () => {
    expect(narrowed(EMPTY_AUDIENCE)).toBe(false);
    expect(narrowed({ ...EMPTY_AUDIENCE, classes: ["c1"] })).toBe(true);
    expect(toggle(["a"], "b", true)).toEqual(["a", "b"]);
    expect(toggle(["a", "b"], "a", false)).toEqual(["b"]);
    expect(audienceProblem({ ...EMPTY_AUDIENCE, parents: false }, false)).toBe(
      "Choose parents, staff or both.",
    );
    expect(audienceProblem(EMPTY_AUDIENCE, true)).toBe("Choose one of your campuses.");
    expect(reachLine({ people: 1, unsubscribed: 2, parents: 1, staff: 0 })).toBe(
      "Reaches 1 person with an email address · 2 unsubscribed won’t get it.",
    );
    expect(reachLine(undefined)).toBe("Working out who it reaches…");
  });

  it("dates each row by what happened last", () => {
    const row = {
      status: "scheduled",
      sent_at: "",
      scheduled_for: "2026-12-10T08:00:00Z",
      started_at: "",
      updated_at: "2026-12-03T10:00:00Z",
    };
    expect(rowDate(row)).toEqual({ label: "Goes out", value: "2026-12-10T08:00:00Z" });
    expect(rowDate({ ...row, status: "draft" }).label).toBe("Edited");
    expect(defaultSchedule(new Date(2026, 11, 31, 15, 0))).toEqual({
      date: "2027-01-01",
      time: "08:00",
    });
  });
});
