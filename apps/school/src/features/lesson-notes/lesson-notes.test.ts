import { describe, expect, it } from "vitest";

import {
  dueLine,
  emptyLesson,
  noteBody,
  shiftWeek,
  validateNote,
  valuesFrom,
  weekDays,
} from "./lesson-notes";

describe("weekDays", () => {
  it("lists Monday to Saturday of the week", () => {
    const days = weekDays("2026-11-30");
    expect(days.map((day) => day.value)).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(days[0]?.label).toBe("Mon 30 Nov");
    expect(weekDays("")).toEqual([]);
  });

  it("moves a week at a time", () => {
    expect(shiftWeek("2026-11-30", 1)).toBe("2026-12-07");
    expect(shiftWeek("2026-11-30", -1)).toBe("2026-11-23");
  });
});

describe("validateNote", () => {
  it("needs a week, a subject and a class, and lesson days in that week", () => {
    const values = valuesFrom(null);
    expect(Object.keys(validateNote(values)).sort()).toEqual([
      "classes",
      "subject",
      "week_starting",
    ]);
    const filled = {
      ...valuesFrom(null, { week: "2026-11-30", subject: "s", classes: ["c"] }),
      lessons: [emptyLesson("2026-12-08")],
    };
    expect(validateNote(filled)).toEqual({
      lessons: "Each lesson’s day must be in the chosen week.",
    });
    expect(validateNote({ ...filled, lessons: [emptyLesson("2026-12-02")] })).toEqual({});
  });
});

describe("noteBody", () => {
  it("leaves out empty lessons", () => {
    const values = {
      ...valuesFrom(null, { week: "2026-11-30", subject: "s", classes: ["c"] }),
      lessons: [emptyLesson(), { ...emptyLesson(), main: "Ratio" }],
    };
    expect(noteBody(values).lessons).toEqual([{ ...emptyLesson(), main: "Ratio" }]);
  });
});

describe("dueLine", () => {
  it("says when a note is due, overdue or how it was submitted", () => {
    const base = { due_on: "2026-11-27", overdue: false, submitted_late: false };
    expect(dueLine({ ...base, status: "draft" })).toBe("Due Fri 27 Nov");
    expect(dueLine({ ...base, status: "returned", overdue: true })).toBe(
      "Overdue · was due Fri 27 Nov",
    );
    expect(dueLine({ ...base, status: "submitted", submitted_late: true })).toBe("Submitted late");
    expect(dueLine({ ...base, status: "approved" })).toBe("Submitted on time");
  });
});
