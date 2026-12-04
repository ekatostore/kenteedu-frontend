import { describe, expect, it } from "vitest";

import type { RowToFix, StudentImport } from "./api";
import {
  columnBadge,
  fileProblem,
  fixKind,
  importLabel,
  mappingWith,
  stepFor,
  takenBy,
} from "./import-steps";

const job: StudentImport = {
  id: "j1",
  filename: "students.xlsx",
  status: "uploaded",
  rows: 3,
  ready: 2,
  need_fix: 1,
  new_guardians: 2,
  missing_columns: [],
  columns: [
    {
      index: 0,
      header: "Name",
      example: "Kwame Asante",
      field: "full_name",
      status: "matched",
      rows_to_check: 0,
    },
    {
      index: 1,
      header: "Class",
      example: "P5 A",
      field: "class",
      status: "check",
      rows_to_check: 3,
    },
    {
      index: 2,
      header: "House",
      example: "Aggrey",
      field: "",
      status: "skipped",
      rows_to_check: 0,
    },
  ],
  rows_to_fix: [],
  fields: [],
  result: null,
};

const row = (problem: string, columns: number[]): RowToFix => ({
  row: 14,
  problem,
  problems: [problem],
  value: "",
  duplicate_of: "",
  columns,
});

describe("import", () => {
  it("picks the step from the import", () => {
    expect(stepFor(undefined, null)).toBe("upload");
    expect(stepFor(job, null)).toBe("match");
    expect(stepFor(job, "review")).toBe("review");
    expect(stepFor({ ...job, status: "importing" }, "review")).toBe("import");
  });

  it("checks the file before sending it", () => {
    expect(fileProblem({ name: "a.XLS", size: 10 })).toContain(".xlsx");
    expect(fileProblem({ name: "a.pdf", size: 10 })).toBe("Choose an Excel (.xlsx) or CSV file.");
    expect(fileProblem({ name: "a.csv", size: 6 * 1024 * 1024 })).toBe("Files can be up to 5 MB.");
    expect(fileProblem({ name: "a.xlsx", size: 10 })).toBe(null);
  });

  it("labels columns and changes one", () => {
    expect(job.columns.map((column) => columnBadge(column).label)).toEqual([
      "Matched",
      "Check 3 rows",
      "Skipped",
    ]);
    expect(mappingWith(job, 2, "house")).toEqual(["full_name", "class", "house"]);
    expect(takenBy(job, 2, "class")).toBe("Class");
    expect(takenBy(job, 2, "")).toBe(null);
  });

  it("chooses how a row is fixed", () => {
    expect(fixKind(row("Class not found", [1]))).toBe("class");
    expect(fixKind(row("Gender must be M or F", [3]))).toBe("gender");
    expect(fixKind(row("Date of birth not understood", [2]))).toBe("date");
    expect(fixKind(row("Missing first or last name", [0, 1]))).toBe("skip");
    expect(fixKind(row("Possible duplicate", []))).toBe("skip");
    expect(importLabel(1)).toBe("Import 1 student");
    expect(importLabel(1409)).toBe("Import 1,409 students");
  });
});
