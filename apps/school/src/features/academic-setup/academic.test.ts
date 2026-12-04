import { describe, expect, it } from "vitest";

import type { AcademicYear } from "@/features/setup/api";

import {
  emptyBand,
  focusYear,
  levelsLabel,
  newYearValues,
  scaleBody,
  scaleProblems,
  termDates,
  termState,
  yearBody,
  yearDates,
  yearValuesFrom,
  type ScaleValues,
} from "./academic";

const year = (name: string, starts_on: string, status: string): AcademicYear => ({
  id: name,
  name,
  short_name: "",
  starts_on,
  ends_on: `${Number(starts_on.slice(0, 4)) + 1}-07-23`,
  status,
  status_label: "",
  structure: "3 terms",
  students: 0,
  terms: [
    {
      id: "t1",
      number: 1,
      name: "Term 1",
      starts_on,
      ends_on: `${starts_on.slice(0, 4)}-12-18`,
      break_starts_on: null,
      break_ends_on: null,
      closed_at: "",
    },
  ],
});

const ges: ScaleValues = {
  name: "GES Basic",
  template: "ges_basic",
  levels: [],
  bands: [
    { grade: "1", low: "80", high: "100", interpretation: "Highest", remark: "Excellent" },
    { grade: "2", low: "50", high: "79", interpretation: "", remark: "" },
    { grade: "3", low: "0", high: "49", interpretation: "", remark: "" },
  ],
  class_score_weight: 30,
  exam_weight: 70,
  rounding: "nearest",
  is_default: true,
};

describe("academic setup", () => {
  it("describes years and terms", () => {
    const current = year("2026/2027", "2026-09-08", "current");
    // Month names follow the browser's locale data ("Sep" or "Sept").
    expect(yearDates(current)).toMatch(/^8 Sept? 2026 – 23 Jul 2027$/);
    expect(termDates({ starts_on: "2027-01-12", ends_on: "2027-04-02" })).toBe("12 Jan – 2 Apr");
    expect(termState({ starts_on: "2026-09-08", ends_on: "2026-12-18" }, "2026-11-29")).toBe("now");
    expect(termState({ starts_on: "2027-01-12", ends_on: "2027-04-02" }, "2026-11-29")).toBe(
      "next",
    );
    expect(focusYear([year("2025/2026", "2025-09-09", "closed"), current])).toBe(current);
  });

  it("suggests the next year and sends a year", () => {
    const values = newYearValues([year("2026/2027", "2026-09-08", "current")], new Date());
    expect(values.name).toBe("2027/2028");
    expect(values.terms).toHaveLength(3);
    const body = yearBody(yearValuesFrom(year("2026/2027", "2026-09-08", "current")));
    expect(body.terms[0]).toEqual({
      name: "Term 1",
      starts_on: "2026-09-08",
      ends_on: "2026-12-18",
      break_starts_on: null,
      break_ends_on: null,
    });
  });

  it("checks a scale like the API", () => {
    expect(scaleProblems(ges)).toEqual([]);
    const gap = {
      ...ges,
      bands: ges.bands.map((band) => (band.grade === "2" ? { ...band, low: "55" } : band)),
    };
    expect(scaleProblems(gap)).toEqual(["No grade covers 50 – 54."]);
    const overlap = {
      ...ges,
      bands: [...ges.bands, { ...emptyBand(), grade: "4", low: "40", high: "45" }],
    };
    expect(scaleProblems(overlap)).toEqual(["Grades 3 and 4 overlap.", "No grade covers 46 – 49."]);
    expect(scaleProblems({ ...ges, exam_weight: 60 })).toEqual([
      "The class score and exam weights must add up to 100%.",
    ]);
    expect(scaleProblems({ ...ges, bands: [...ges.bands, emptyBand()] })[0]).toBe(
      "Every grade needs a label.",
    );
    expect(scaleBody(ges).bands[0]).toEqual({
      grade: "1",
      low: 80,
      high: 100,
      interpretation: "Highest",
      remark: "Excellent",
    });
    expect(levelsLabel(["Primary 1", "Primary 2", "JHS 3"])).toBe("Primary 1 – JHS 3");
    expect(levelsLabel([])).toBe("Not in use");
  });
});
