import { describe, expect, it } from "vitest";

import { emptyIncident, incidentBody, suspensionText, validateIncident } from "./discipline";

const TODAY = "2026-12-03";

describe("validateIncident", () => {
  it("needs a student, what happened, a day not in the future, and suspension days", () => {
    const empty = emptyIncident(TODAY);
    expect(Object.keys(validateIncident(empty, TODAY)).sort()).toEqual([
      "description",
      "incident_type",
      "students",
    ]);
    const filled = {
      ...empty,
      students: [{ id: "s", name: "Efua", detail: "" }],
      incident_type: "t",
      description: "Fought",
    };
    expect(validateIncident(filled, TODAY)).toEqual({});
    expect(validateIncident({ ...filled, occurred_on: "2026-12-04" }, TODAY)).toEqual({
      occurred_on: "Choose today or an earlier day.",
    });
    expect(
      validateIncident(
        {
          ...filled,
          action: "suspension",
          suspended_from: "2026-12-07",
          suspended_until: "2026-12-05",
        },
        TODAY,
      ),
    ).toEqual({ suspended_until: "After the first day." });
  });
});

describe("incidentBody", () => {
  it("sends suspension days only for a suspension, and sharing only for the office", () => {
    const values = {
      ...emptyIncident(TODAY),
      incident_type: "t",
      description: " Fought ",
      suspended_from: "2026-12-07",
      shared_with_parents: true,
    };
    const teacher = incidentBody(values, { manages: false });
    expect(teacher.suspended_from).toBe(null);
    expect("shared_with_parents" in teacher).toBe(false);
    expect(teacher.description).toBe("Fought");
    expect(incidentBody(values, { manages: true }).shared_with_parents).toBe(true);
  });
});

describe("suspensionText", () => {
  it("shows the days", () => {
    expect(suspensionText("2026-12-07", "2026-12-09")).toBe("Suspended 7 Dec – 9 Dec");
    expect(suspensionText(null, null)).toBe("");
  });
});
