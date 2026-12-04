import { count } from "@/lib/format";

import type { Assignment, Subject } from "./api";

/** Subjects & assignments (06/03) and Add subject (06/11). */

export const KINDS = [
  { value: "core", label: "Core" },
  { value: "elective", label: "Elective" },
] as const;

/** "KG 1 – JHS 3" from the subject's levels in school order (positions from the levels list). */
export function levelRange(levels: { id: string; name: string }[], order: string[]): string {
  if (levels.length === 0) return "Not taught yet";
  const sorted = [...levels].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const first = sorted[0]?.name ?? "";
  const last = sorted[sorted.length - 1]?.name ?? "";
  return sorted.length === 1 ? first : `${first} – ${last}`;
}

export function filterSubjects(subjects: Subject[], q: string, department: string): Subject[] {
  const text = q.trim().toLowerCase();
  return subjects.filter(
    (subject) =>
      (!department ||
        (department === "none"
          ? subject.department === null
          : subject.department?.id === department)) &&
      (!text ||
        subject.name.toLowerCase().includes(text) ||
        subject.code.toLowerCase().includes(text)),
  );
}

export interface SubjectValues {
  name: string;
  code: string;
  department: string;
  kind: string;
  levels: string[];
  periods_per_week: string;
}

export type SubjectErrors = Partial<Record<keyof SubjectValues, string>>;

export function subjectValuesFrom(subject: Subject | null): SubjectValues {
  return {
    name: subject?.name ?? "",
    code: subject?.code ?? "",
    department: subject?.department?.id ?? "",
    kind: subject?.kind ?? "core",
    levels: subject?.levels.map((level) => level.id) ?? [],
    periods_per_week: String(subject?.periods_per_week ?? 4),
  };
}

/** A code from the name: "Career Technology" → "CT", "French" → "FRE". */
export function suggestCode(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /[A-Za-z]/.test(word));
  if (words.length === 0) return "";
  if (words.length === 1)
    return (words[0] ?? "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();
  return words
    .map((word) => word.replace(/[^A-Za-z]/g, "")[0] ?? "")
    .join("")
    .slice(0, 4)
    .toUpperCase();
}

export function validateSubject(
  values: SubjectValues,
  others: Subject[],
  editing: string | null,
): SubjectErrors {
  const errors: SubjectErrors = {};
  if (!values.name.trim()) errors.name = "Give the subject a name.";
  const code = values.code.trim().toUpperCase();
  if (!code) errors.code = "Give the subject a short code, like MTH.";
  else if (code.length > 10) errors.code = "Keep the code to 10 characters.";
  else if (
    others.some((subject) => subject.id !== editing && subject.code.toUpperCase() === code)
  ) {
    errors.code = "Another subject has this code.";
  }
  const periods = Number(values.periods_per_week);
  if (!/^\d+$/.test(values.periods_per_week.trim()) || periods > 20) {
    errors.periods_per_week = "Enter a number from 0 to 20.";
  }
  return errors;
}

export function subjectBody(values: SubjectValues) {
  return {
    name: values.name.trim().replace(/\s+/g, " "),
    code: values.code.trim().toUpperCase(),
    department: values.department || null,
    kind: values.kind,
    levels: values.levels,
    periods_per_week: Number(values.periods_per_week),
  };
}

export interface AssignmentDraft {
  teacher: string;
  periods: string;
}

export const draftOf = (row: Assignment): AssignmentDraft => ({
  teacher: row.teacher?.id ?? "",
  periods: String(row.periods_per_week),
});

/** PUT subjects/assignments/: only the rows that changed. */
export function changedAssignments(rows: Assignment[], drafts: Record<number, AssignmentDraft>) {
  return rows.flatMap((row) => {
    const draft = drafts[row.id];
    if (!draft) return [];
    const periods = Number(draft.periods);
    const before = draftOf(row);
    if (draft.teacher === before.teacher && draft.periods === before.periods) return [];
    return [
      {
        id: row.id,
        teacher: draft.teacher || null,
        periods_per_week:
          Number.isInteger(periods) && periods >= 0 && periods <= 20
            ? periods
            : row.periods_per_week,
      },
    ];
  });
}

export const periodsProblem = (text: string): string | null =>
  /^\d{1,2}$/.test(text.trim()) && Number(text) <= 20 ? null : "0 to 20";

/** "2 subjects need attention: a teacher is on leave and French has no teacher." */
export function attentionLine(
  rows: Assignment[],
  drafts: Record<number, AssignmentDraft>,
  away: Set<string>,
): string | null {
  const missing: string[] = [];
  let onLeave = 0;
  for (const row of rows) {
    const teacher = drafts[row.id]?.teacher ?? row.teacher?.id ?? "";
    if (!teacher) missing.push(row.subject.name);
    else if (away.has(teacher)) onLeave += 1;
  }
  const total = missing.length + onLeave;
  if (total === 0) return null;
  const parts: string[] = [];
  if (onLeave > 0)
    parts.push(onLeave === 1 ? "a teacher is on leave" : `${count(onLeave)} teachers are on leave`);
  if (missing.length === 1) parts.push(`${missing[0]} has no teacher`);
  else if (missing.length > 1) parts.push(`${count(missing.length)} subjects have no teacher`);
  return `${total === 1 ? "1 subject needs" : `${count(total)} subjects need`} attention: ${parts.join(" and ")}.`;
}
