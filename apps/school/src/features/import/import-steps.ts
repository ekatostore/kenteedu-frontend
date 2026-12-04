import { count } from "@/lib/format";

import type { RowToFix, StudentImport } from "./api";

/** Import students (05/07): the four steps and what each row or column needs. */

export const IMPORT_STEPS = [
  { key: "upload", label: "Upload file" },
  { key: "match", label: "Match columns" },
  { key: "review", label: "Review & fix" },
  { key: "import", label: "Import" },
] as const;

export type ImportStep = (typeof IMPORT_STEPS)[number]["key"];

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** The step on screen: ?step= while the file is being prepared, Import once it has run. */
export function stepFor(job: StudentImport | undefined, wanted: string | null): ImportStep {
  if (!job) return "upload";
  if (job.status !== "uploaded") return "import";
  return wanted === "review" ? "review" : "match";
}

export function importAddress(id: string, step: "match" | "review"): string {
  return `/students/import?id=${encodeURIComponent(id)}${step === "review" ? "&step=review" : ""}`;
}

/** What the browser can say about a file before sending it. */
export function fileProblem(file: { name: string; size: number }): string | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) {
    return "Old Excel files (.xls) can’t be read. In Excel, choose Save As → Excel Workbook (.xlsx).";
  }
  if (!name.endsWith(".xlsx") && !name.endsWith(".csv"))
    return "Choose an Excel (.xlsx) or CSV file.";
  if (file.size > MAX_FILE_BYTES) return "Files can be up to 5 MB.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

export function columnBadge(column: StudentImport["columns"][number]): {
  tone: "success" | "warning" | "neutral";
  label: string;
} {
  if (column.status === "skipped") return { tone: "neutral", label: "Skipped" };
  if (column.status === "check") {
    return {
      tone: "warning",
      label:
        column.rows_to_check === 1 ? "Check 1 row" : `Check ${count(column.rows_to_check)} rows`,
    };
  }
  return { tone: "success", label: "Matched" };
}

/** PUT …/import/<id>/ takes one field per column. */
export function mappingWith(job: StudentImport, index: number, field: string): string[] {
  return job.columns.map((column) => (column.index === index ? field : column.field));
}

/** Which other column already imports as this field ("Only one column can be …"). */
export function takenBy(job: StudentImport, index: number, field: string): string | null {
  if (!field) return null;
  const other = job.columns.find((column) => column.index !== index && column.field === field);
  return other ? other.header || `Column ${other.index + 1}` : null;
}

export type FixKind = "class" | "gender" | "date" | "text" | "skip";

/** How a row's first problem is fixed: a class list, M/F, a date, plain text, or skipping. */
export function fixKind(row: RowToFix): FixKind {
  if (row.columns.length !== 1) return "skip";
  const problem = row.problem;
  if (problem.startsWith("Class") || problem === "Missing class") return "class";
  if (problem.startsWith("Gender")) return "gender";
  if (problem.includes("date") || problem.includes("Date")) return "date";
  return "text";
}

export function fixHint(row: RowToFix): string | null {
  if (row.problem === "Possible duplicate") {
    return row.duplicate_of
      ? `Already enrolled as ${row.duplicate_of}. Skip the row unless it’s a different child.`
      : "Someone with this name and date of birth is already enrolled.";
  }
  if (row.problem.startsWith("Same student as row")) return "Skip one of the two rows.";
  if (row.problem === "Class is full")
    return "Choose another class, or make room in this one first.";
  if (fixKind(row) === "date") return "Day first: 12/03/2015.";
  return null;
}

export function importLabel(ready: number): string {
  return ready === 1 ? "Import 1 student" : `Import ${count(ready)} students`;
}
