import { describe, expect, it } from "vitest";

import type { Gradebook } from "./api";
import {
  assessmentBody,
  assessmentDates,
  assessmentValuesFrom,
  cellKey,
  cellProblem,
  cellText,
  componentLabel,
  parseCell,
  remarkChanges,
  scoreChanges,
  settle,
  summaryLine,
  validateAssessment,
  sheetStatus,
  defaultAssessment,
  groupLabel,
  columnsFor,
  rowsAt,
  venuesOf,
  paperValuesFrom,
  validatePaper,
} from "./exams";

const book = {
  columns: [
    { id: "t1", name: "Test 1", kind: "class_test", component: "class", max_score: 10, share: 10 },
    { id: "ex", name: "Exam", kind: "exam", component: "exam", max_score: 70, share: 70 },
  ],
  rows: [
    {
      student: { id: "s1", full_name: "Efua", initials: "EB", admission_number: "" },
      scores: { t1: { value: 9, mark: "" }, ex: { value: null, mark: "absent" } },
      class_part: null,
      exam_part: null,
      total: null,
      grade: null,
      remark: "",
      own_remark: "",
      missing: 0,
      over_max: [],
    },
  ],
  summary: { students: 1, scored: 0, average: null, highest: null, lowest: null },
} as unknown as Gradebook;

const term = { starts_on: "2026-09-08", ends_on: "2026-12-18", name: "Term 1" };

describe("exams", () => {
  it("reads and writes score cells", () => {
    expect(cellText({ value: 9, mark: "" })).toBe("9");
    expect(cellText({ value: null, mark: "absent" })).toBe("AB");
    expect(parseCell(" ab ")).toEqual({ value: null, mark: "absent" });
    expect(parseCell("7.5")).toEqual({ value: 7.5, mark: "" });
    expect(parseCell("")).toEqual({ value: null, mark: "" });
    expect(parseCell("x")).toBe(null);
    expect(cellProblem("12", 10)).toBe("over_max");
    expect(cellProblem("-1", 10)).toBe("not_a_score");
    expect(cellProblem("EX", 10)).toBe(null);
  });

  it("sends only what changed", () => {
    const draft = { [cellKey("s1", "t1")]: "9", [cellKey("s1", "ex")]: "64" };
    expect(scoreChanges(book, draft)).toEqual([
      { student: "s1", assessment: "ex", value: 64, mark: "" },
    ]);
    expect(scoreChanges(book, { [cellKey("s1", "ex")]: "ab" })).toEqual([]);
    expect(scoreChanges(book, { [cellKey("s1", "t1")]: "" })).toEqual([
      { student: "s1", assessment: "t1", value: null, mark: "" },
    ]);
    expect(remarkChanges(book, { s1: " Good effort " })).toEqual({ s1: "Good effort" });
    expect(settle({ a: "1", b: "2" }, { a: "1", b: "3" })).toEqual({ b: "2" });
    expect(summaryLine(book.summary)).toBe("1 students · no totals yet");
  });

  it("checks and sends an assessment", () => {
    const values = {
      ...assessmentValuesFrom(null, "t"),
      name: "Class test 3",
      starts_on: "2026-11-06",
      classes: ["c1"],
    };
    expect(validateAssessment(values, term)).toEqual({});
    expect(validateAssessment({ ...values, classes: [], starts_on: "2027-01-10" }, term)).toEqual({
      starts_on: "Choose a date in Term 1.",
      classes: "Choose at least one class.",
    });
    expect(assessmentBody({ ...values, weight: "10" }, "open", false)).toMatchObject({
      name: "Class test 3",
      weight: 10,
      ends_on: "2026-11-06",
      classes: ["c1"],
      status: "open",
      term: "t",
    });
    expect(
      assessmentDates({ starts_on: "2026-12-01", ends_on: "2026-12-11" }, (d) =>
        d.endsWith("01") ? "1 Dec" : "11 Dec",
      ),
    ).toBe("1 – 11 Dec");
    expect(componentLabel({ key: "exam", label: "Exam" }, { class: 30, exam: 70 })).toBe(
      "Exam (70%)",
    );
  });

  it("names a sheet's status", () => {
    expect(sheetStatus("submitted").label).toBe("Waiting for approval");
    expect(sheetStatus("unknown").tone).toBe("neutral");
  });

  it("lays out the exam timetable", () => {
    expect(
      defaultAssessment([
        { id: "a", kind: "class_test" },
        { id: "b", kind: "exam" },
      ]),
    ).toBe("b");
    expect(defaultAssessment([])).toBe("");
    expect(groupLabel("All JHS")).toBe("JHS");
    const levels = [
      { id: "k1", name: "KG 1" },
      { id: "j1", name: "JHS 1" },
    ];
    const rows = [
      {
        date: "2026-12-01",
        starts_at: "08:00",
        ends_at: "10:00",
        papers: { j1: { id: "p1", subject: "Maths" } },
        invigilators: [],
        venues: ["Main Hall"],
        ids: ["p1"],
      },
    ];
    expect(columnsFor({ levels, rows }, "").map((level) => level.id)).toEqual(["j1"]);
    expect(columnsFor({ levels, rows }, "jhs")).toHaveLength(2);
    expect(rowsAt(rows, "Library")).toHaveLength(0);
    expect(venuesOf([{ venue: "B" }, { venue: "" }, { venue: "A" }, { venue: "B" }])).toEqual([
      "A",
      "B",
    ]);
  });

  it("checks a paper", () => {
    const values = { ...paperValuesFrom(null, "2026-12-01"), subject: "s", levels: ["j1"] };
    expect(validatePaper(values, term)).toEqual({});
    expect(validatePaper({ ...values, ends_at: "07:00", date: "2027-02-01" }, term)).toEqual({
      date: "Choose a date in Term 1.",
      ends_at: "Must be after the start time.",
    });
  });
});
