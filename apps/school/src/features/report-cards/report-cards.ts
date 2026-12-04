import type { Card, ClassCards, Remarks } from "./api";

/** Report cards (06/08). */

export const REMARK_FIELDS = [
  "conduct",
  "interests",
  "class_teacher_remark",
  "head_remark",
  "promoted_to",
] as const;

export const REMARK_LIMITS: Record<keyof Remarks, number> = {
  conduct: 300,
  interests: 300,
  class_teacher_remark: 600,
  head_remark: 600,
  promoted_to: 40,
};

export const REMARK_LABELS: Record<keyof Remarks, string> = {
  conduct: "Conduct & attitude",
  interests: "Interests",
  class_teacher_remark: "Class teacher’s remark",
  head_remark: "Head’s remark",
  promoted_to: "Promoted to",
};

/** The typed remarks that differ from the card's, trimmed, as the API takes them. */
export function remarkChanges(
  saved: Remarks,
  typed: Partial<Remarks>,
  head: boolean,
): Partial<Remarks> {
  const changes: Partial<Remarks> = {};
  for (const field of REMARK_FIELDS) {
    if (field === "head_remark" && !head) continue;
    const value = typed[field];
    if (value !== undefined && value.trim() !== saved[field]) changes[field] = value.trim();
  }
  return changes;
}

/** "1 (80–100) Highest · 2 (70–79) Higher …". */
export function gradingLine(key: Card["grading_key"]): string {
  return key
    .map(
      (band) =>
        `${band.grade} (${band.low}–${band.high})${band.interpretation ? ` ${band.interpretation}` : ""}`,
    )
    .join(" · ");
}

export const score = (value: number | null) => (value === null ? "—" : String(value));

/** Where a student sits in the class list, and who comes before and after. */
export function neighbours(rows: ClassCards["results"], studentId: string) {
  const index = rows.findIndex((row) => row.student.id === studentId);
  return {
    index,
    previous: index > 0 ? rows[index - 1]?.student.id : undefined,
    next: index >= 0 && index < rows.length - 1 ? rows[index + 1]?.student.id : undefined,
  };
}

/** "34 of 38 remarks complete". */
export const remarksLine = (list: Pick<ClassCards, "remarks_done" | "students">) =>
  `${list.remarks_done} of ${list.students} remarks complete`;

/** The first subjects not yet approved, for the publish note. */
export function notApprovedLine(subjects: string[]): string {
  if (subjects.length === 0) return "";
  const shown = subjects.slice(0, 4).join(", ");
  const more = subjects.length > 4 ? ` and ${subjects.length - 4} more` : "";
  return `${shown}${more}`;
}

export const cardHref = (studentId: string, term?: string) =>
  `/report-cards/${studentId}${term ? `?term=${encodeURIComponent(term)}` : ""}`;
