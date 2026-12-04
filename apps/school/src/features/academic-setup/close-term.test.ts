import { describe, expect, it } from "vitest";

import type { AcademicYear } from "@/features/setup/api";

import type { CloseScreen } from "./api";
import {
  builtLink,
  carryValuesFrom,
  closeBody,
  nextYears,
  termToClose,
  termToReopen,
  validateCarry,
} from "./close-term";

const term = (id: string, number: number, starts_on: string, ends_on: string, closed_at = "") => ({
  id,
  number,
  name: `Term ${number}`,
  starts_on,
  ends_on,
  break_starts_on: null,
  break_ends_on: null,
  closed_at,
});

const year = (
  id: string,
  status: string,
  starts_on: string,
  terms = [term(`${id}-1`, 1, starts_on, starts_on)],
): AcademicYear => ({
  id,
  name: id,
  short_name: id,
  starts_on,
  ends_on: starts_on,
  status,
  status_label: "",
  structure: "",
  students: 0,
  terms,
});

const current = year("2026", "current", "2026-09-08", [
  term("t1", 1, "2026-09-08", "2026-12-18", "2026-12-18T12:00:00Z"),
  term("t2", 2, "2027-01-12", "2027-04-02"),
  term("t3", 3, "2027-04-27", "2027-07-23"),
]);

const screen = (last: boolean, warnings = 1): CloseScreen => ({
  term: {
    id: "t2",
    name: "Term 2",
    year: "2026/2027",
    starts_on: "2027-01-12",
    ends_on: "2027-04-02",
    closed_at: "",
  },
  checks: [
    {
      key: "registers",
      label: "All registers submitted",
      detail: "",
      state: warnings ? "warning" : "done",
      action: null,
    },
    { key: "lock", label: "Locked", detail: "", state: "done", action: null },
  ],
  next_term: last
    ? null
    : {
        id: "t3",
        name: "Term 3",
        year: "2026/2027",
        starts_on: "2027-04-27",
        ends_on: "2027-07-23",
        closed_at: "",
      },
  is_last_term: last,
});

describe("close term", () => {
  it("finds the term to close and the one to reopen", () => {
    const years = [year("2025", "closed", "2025-09-08"), current];
    expect(termToClose(years)?.term.id).toBe("t2");
    expect(termToReopen(years)?.id).toBe("t1");
    expect(termToClose([year("2027", "draft", "2027-09-07")])).toBe(null);
  });

  it("offers the draft years after the current one", () => {
    const years = [
      current,
      year("2027", "draft", "2027-09-07"),
      year("2024", "draft", "2024-09-01"),
    ];
    expect(nextYears(years).map((item) => item.id)).toEqual(["2027"]);
    expect(carryValuesFrom(screen(true), nextYears(years)).year).toBe("2027");
  });

  it("checks and sends the carry-over", () => {
    const values = carryValuesFrom(screen(false), []);
    expect(validateCarry(values, screen(false))).toEqual({});
    expect(validateCarry({ ...values, starts_on: "2027-03-01" }, screen(false)).starts_on).toBe(
      "Must be after Term 2 ends.",
    );
    expect(validateCarry({ ...values, year: "" }, screen(true))).toEqual({
      year: "Choose the new academic year.",
    });
    expect(closeBody(values, screen(false))).toEqual({
      force: true,
      keep_timetable: true,
      keep_teachers: true,
      starts_on: "2027-04-27",
      ends_on: "2027-07-23",
    });
    expect(closeBody({ ...values, year: "y" }, screen(true, 0))).toEqual({
      force: false,
      keep_timetable: true,
      keep_teachers: true,
      next_year: { id: "y" },
    });
  });

  it("links only to pages that exist", () => {
    expect(builtLink("/exams/approval")).toBe(true);
    expect(builtLink("/fees/invoices/generate")).toBe(true);
    expect(builtLink("/library/loans")).toBe(false);
  });
});
