import { describe, expect, it } from "vitest";

import type { Lesson } from "./api";
import {
  dropAction,
  nextPeriod,
  schoolDayProblems,
  startDay,
  statusPill,
  subjectTone,
  versionLine,
} from "./timetable";

const lesson = (id: number): Lesson => ({
  id,
  day: 0,
  period: "p1",
  starts_at: "08:00",
  ends_at: "08:45",
  assignment: 9,
  subject: { id: "s", name: "Maths", code: "MTH" },
  teacher: null,
  room: "",
});

describe("timetable", () => {
  it("describes the version", () => {
    const term = { id: "t", name: "Term 1", year: "2026/27" };
    expect(versionLine({ term, timetable: null })).toBe("Term 1 · No timetable yet");
    const draft = {
      id: "x",
      version: 3,
      status: "draft",
      status_label: "",
      updated_at: "",
      published_at: "",
    };
    expect(versionLine({ term, timetable: draft })).toBe("Term 1 · Version 3 (draft)");
    expect(statusPill({ timetable: draft })).toEqual({ tone: "warning", text: "Draft" });
    expect(statusPill({ timetable: null }).text).toBe("Not started");
    expect(subjectTone("maths")).toBe(subjectTone("maths"));
  });

  it("places, moves and swaps", () => {
    expect(dropAction({ kind: "new", assignment: 9, label: "" }, 1, "p2", undefined)).toEqual({
      kind: "place",
      assignment: 9,
      day: 1,
      period: "p2",
    });
    expect(dropAction({ kind: "new", assignment: 9, label: "" }, 1, "p2", lesson(4))).toBe(null);
    expect(dropAction({ kind: "lesson", lesson: 4, label: "" }, 1, "p2", lesson(5))).toEqual({
      kind: "move",
      lesson: 4,
      day: 1,
      period: "p2",
    });
    expect(dropAction({ kind: "lesson", lesson: 4, label: "" }, 0, "p1", lesson(4))).toBe(null);
    expect(startDay([{ day: 0 }, { day: 1 }], new Date(2026, 10, 29))).toBe(0); // a Sunday → Monday
    expect(startDay([{ day: 0 }, { day: 1 }], new Date(2026, 10, 24))).toBe(1); // a Tuesday
  });

  it("checks the school day", () => {
    const periods = [
      { starts_at: "08:00", ends_at: "08:45", kind: "lesson", label: "" },
      { starts_at: "08:40", ends_at: "09:30", kind: "break", label: "" },
    ];
    expect(schoolDayProblems([0], periods)).toEqual([
      "08:40 starts before the period before it ends (08:45).",
    ]);
    expect(schoolDayProblems([], [])).toEqual([
      "Choose at least one school day.",
      "Add at least one period.",
    ]);
    expect(nextPeriod(periods.slice(0, 1))).toEqual({
      starts_at: "08:45",
      ends_at: "09:30",
      kind: "lesson",
      label: "",
    });
  });
});
