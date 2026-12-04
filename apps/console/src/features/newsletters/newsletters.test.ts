import { describe, expect, it } from "vitest";

import {
  audienceProblem,
  EMPTY_AUDIENCE,
  narrowed,
  reachLine,
  rowDate,
  saveBody,
  valuesFrom,
} from "./newsletters";

describe("console newsletters", () => {
  it("starts a new one to every running school", () => {
    const values = valuesFrom(null);
    expect(values.audience.statuses).toEqual(["trial", "active", "read_only"]);
    expect(saveBody({ ...values, title: " Update " }).title).toBe("Update");
  });

  it("says which schools it goes to", () => {
    expect(narrowed(EMPTY_AUDIENCE)).toBe(false);
    expect(narrowed({ ...EMPTY_AUDIENCE, schools: ["s1"] })).toBe(true);
    expect(audienceProblem({ ...EMPTY_AUDIENCE, statuses: [] })).toBe(
      "Choose at least one kind of school.",
    );
    expect(audienceProblem({ ...EMPTY_AUDIENCE, statuses: [], schools: ["s1"] })).toBeNull();
    expect(reachLine({ people: 40, unsubscribed: 0, schools: 12 })).toBe(
      "Reaches 40 people at 12 schools.",
    );
  });

  it("dates a sent row by when it went", () => {
    const row = {
      status: "sent",
      sent_at: "2026-12-03T10:00:00Z",
      scheduled_for: "",
      started_at: "2026-12-03T09:59:00Z",
      updated_at: "2026-12-03T10:00:00Z",
    };
    expect(rowDate(row)).toEqual({ label: "Sent", value: "2026-12-03T10:00:00Z" });
  });
});
