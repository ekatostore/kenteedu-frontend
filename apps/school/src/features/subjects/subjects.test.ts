import { describe, expect, it } from "vitest";

import type { Assignment, Subject } from "./api";
import {
  attentionLine,
  changedAssignments,
  filterSubjects,
  levelRange,
  subjectBody,
  subjectValuesFrom,
  suggestCode,
  validateSubject,
} from "./subjects";

const subject = (id: string, code: string, name: string, department: string | null): Subject => ({
  id,
  code,
  name,
  department: department ? { id: department, name: department } : null,
  kind: "core",
  periods_per_week: 4,
  levels: [],
  classes: 0,
  unassigned: 0,
});

const row = (id: number, name: string, teacher: string | null): Assignment => ({
  id,
  school_class: { id: "c", name: "JHS 2B" },
  subject: { id: name, name, code: "" },
  teacher: teacher ? { id: teacher, full_name: teacher, initials: "", status: "active" } : null,
  periods_per_week: 4,
});

describe("subjects", () => {
  it("describes and filters the catalogue", () => {
    const order = ["kg1", "p1", "j3"];
    expect(
      levelRange(
        [
          { id: "j3", name: "JHS 3" },
          { id: "kg1", name: "KG 1" },
        ],
        order,
      ),
    ).toBe("KG 1 – JHS 3");
    expect(levelRange([], order)).toBe("Not taught yet");
    const list = [subject("1", "MTH", "Mathematics", "maths"), subject("2", "FRE", "French", null)];
    expect(filterSubjects(list, "fre", "").map((item) => item.code)).toEqual(["FRE"]);
    expect(filterSubjects(list, "", "none").map((item) => item.code)).toEqual(["FRE"]);
    expect(filterSubjects(list, "", "maths").map((item) => item.code)).toEqual(["MTH"]);
  });

  it("checks and sends a subject", () => {
    expect(suggestCode("Career Technology")).toBe("CT");
    expect(suggestCode("French")).toBe("FRE");
    const values = {
      ...subjectValuesFrom(null),
      name: " Career  Technology",
      code: "cte",
      levels: ["j1"],
    };
    expect(validateSubject(values, [subject("1", "MTH", "Mathematics", null)], null)).toEqual({});
    expect(
      validateSubject({ ...values, code: "mth" }, [subject("1", "MTH", "Mathematics", null)], null)
        .code,
    ).toBe("Another subject has this code.");
    expect(validateSubject({ ...values, periods_per_week: "21" }, [], null).periods_per_week).toBe(
      "Enter a number from 0 to 20.",
    );
    expect(subjectBody(values)).toEqual({
      name: "Career Technology",
      code: "CTE",
      department: null,
      kind: "core",
      levels: ["j1"],
      periods_per_week: 4,
    });
  });

  it("sends only changed assignments and sums up what needs attention", () => {
    const rows = [row(1, "Mathematics", "t1"), row(2, "French", null), row(3, "Science", "t2")];
    const drafts = {
      1: { teacher: "t1", periods: "4" },
      2: { teacher: "t3", periods: "2" },
      3: { teacher: "t2", periods: "4" },
    };
    expect(changedAssignments(rows, drafts)).toEqual([
      { id: 2, teacher: "t3", periods_per_week: 2 },
    ]);
    expect(attentionLine(rows, {}, new Set(["t2"]))).toBe(
      "2 subjects need attention: a teacher is on leave and French has no teacher.",
    );
    expect(attentionLine(rows, drafts, new Set())).toBe(null);
  });
});
