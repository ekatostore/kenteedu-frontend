import { describe, expect, it } from "vitest";

import type { SheetRow } from "./api";
import {
  allPresent,
  classOption,
  countMarks,
  hasChanges,
  lateCaption,
  marksBody,
  marksFrom,
  percent,
  rateTone,
  registerFiltersFrom,
  registerSearch,
  registerState,
  reportQuery,
  savedMessage,
  standInText,
} from "./attendance";

const row = (id: string, status: string | null, note = ""): SheetRow => ({
  student: { id, full_name: id, initials: "", admission_number: "" },
  status,
  note,
});

describe("attendance", () => {
  it("keeps the register in the address", () => {
    const filters = registerFiltersFrom(
      new URLSearchParams("class=c1&date=2026-11-23&session=afternoon"),
      "2026-11-29",
    );
    expect(filters).toEqual({ class: "c1", date: "2026-11-23", session: "afternoon" });
    expect(
      registerSearch({ ...filters, date: "2026-11-29", session: "morning" }, "2026-11-29"),
    ).toBe("?class=c1");
    expect(registerFiltersFrom(new URLSearchParams("date=bad"), "2026-11-29").date).toBe(
      "2026-11-29",
    );
  });

  it("marks, counts and sends", () => {
    const rows = [row("a", "present"), row("b", null), row("c", "absent", "Sick")];
    const marks = marksFrom(rows);
    expect(countMarks(marks)).toEqual({ present: 1, absent: 1, late: 0, excused: 0, unmarked: 1 });
    const filled = allPresent(marks);
    expect(countMarks(filled).present).toBe(2);
    expect(filled.c?.status).toBe("absent");
    expect(marksBody(rows, marks)).toEqual([
      { student: "a", status: "present", note: "" },
      { student: "c", status: "absent", note: "Sick" },
    ]);
    expect(hasChanges(rows, marks)).toBe(false);
    expect(hasChanges(rows, filled)).toBe(true);
    expect(
      registerState({ register: null, problem: "Registers can’t be taken for a future date." }),
    ).toBe("closed");
    expect(savedMessage(true, 2, false)).toBe("Register submitted. 2 guardians are being texted.");
  });

  it("reads the report", () => {
    expect(rateTone(96, 95, 90)).toBe("success");
    expect(rateTone(92, 95, 90)).toBe("warning");
    expect(rateTone(85, 95, 90)).toBe("danger");
    expect(percent(95.8)).toBe("95.8%");
    expect(percent(96)).toBe("96%");
    expect(lateCaption({ late: 4, late_peak_day: "Monday" })).toBe("Mostly Mondays");
    expect(
      reportQuery({ level: "", class: "", period: "custom", start: "2026-11-01", end: "" }).period,
    ).toBe("this_term");
    expect(
      reportQuery({
        level: "l",
        class: "",
        period: "custom",
        start: "2026-11-01",
        end: "2026-11-20",
      }),
    ).toEqual({
      level: "l",
      school_class: undefined,
      period: "custom",
      start: "2026-11-01",
      end: "2026-11-20",
    });
  });
});

describe("class teachers and stand-ins", () => {
  it("names whose class it is in an admin's picker", () => {
    expect(
      classOption({ name: "JHS 1A", is_class_teacher: true, class_teacher: "Kofi Mensah" }),
    ).toBe("JHS 1A");
    expect(
      classOption({ name: "JHS 1A", is_class_teacher: false, class_teacher: "Kofi Mensah" }),
    ).toBe("JHS 1A · Kofi Mensah");
    expect(classOption({ name: "P6B", is_class_teacher: false, class_teacher: null })).toBe(
      "P6B · no class teacher",
    );
  });

  it("tells an admin they're standing in", () => {
    expect(standInText(true, "Kofi Mensah")).toBe(null);
    expect(standInText(false, "Kofi Mensah")).toBe(
      "You’re standing in for Kofi Mensah, the class teacher. The register will show you took it.",
    );
    expect(standInText(false, null)).toContain("no class teacher");
    expect(standInText(false, "Kofi Mensah", "Kofi Mensah")).toBe(
      "This register was taken by Kofi Mensah. Your changes are saved to it.",
    );
  });
});
