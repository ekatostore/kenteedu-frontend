import { describe, expect, it } from "vitest";

import { validateVisit, visitBody, visitValuesFrom } from "./health";

const NOW = "2026-12-03T10:00";

describe("validateVisit", () => {
  it("needs a student, a complaint, a time not in the future and a sensible temperature", () => {
    const empty = visitValuesFrom(null, NOW);
    expect(Object.keys(validateVisit(empty, NOW)).sort()).toEqual(["complaint", "student"]);
    const filled = {
      ...empty,
      student: [{ id: "s", name: "Efua", detail: "" }],
      complaint: "Headache",
    };
    expect(validateVisit(filled, NOW)).toEqual({});
    expect(validateVisit({ ...filled, temperature: "52" }, NOW)).toEqual({
      temperature: "Between 30 and 45 °C.",
    });
    expect(validateVisit({ ...filled, visited_at: "2026-12-03T11:00" }, NOW)).toEqual({
      visited_at: "Choose now or earlier.",
    });
  });
});

describe("visitBody", () => {
  it("always shares a student sent home, and sends the temperature with one decimal", () => {
    const values = {
      ...visitValuesFrom(null, NOW),
      student: [{ id: "s", name: "Efua", detail: "" }],
      complaint: " Fever ",
      temperature: "38",
      outcome: "sent_home",
      referred_to: "Korle Bu",
    };
    const body = visitBody(values);
    expect(body.shared_with_parents).toBe(true);
    expect(body.temperature).toBe("38.0");
    expect(body.referred_to).toBe("");
    expect(body.complaint).toBe("Fever");
  });
});
