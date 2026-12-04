import type { Assessment, ExamTimetable, Gradebook, Paper, PaperBody, ScoreChange } from "./api";

/** Exams & assessments (06/06), gradebook (06/07), results approval (06/16). */

export const ASSESSMENT_STATUS: Record<string, "neutral" | "info" | "warning" | "success"> = {
  draft: "neutral",
  scheduled: "info",
  grading: "warning",
  published: "success",
};

export const SHEET_STATUS: Record<
  string,
  { tone: "neutral" | "warning" | "success" | "danger"; label: string }
> = {
  draft: { tone: "neutral", label: "Not submitted" },
  submitted: { tone: "warning", label: "Waiting for approval" },
  approved: { tone: "success", label: "Approved" },
  returned: { tone: "danger", label: "Sent back" },
};

export const sheetStatus = (status: string) =>
  SHEET_STATUS[status] ?? { tone: "neutral" as const, label: "Not submitted" };

export const APPROVAL_TABS = [
  { value: "waiting", label: "Waiting" },
  { value: "approved", label: "Approved" },
  { value: "returned", label: "Sent back" },
  { value: "not_submitted", label: "Not submitted" },
] as const;

export type ApprovalTab = (typeof APPROVAL_TABS)[number]["value"];

/** "20 Oct", "1 – 11 Dec", or "—". */
export function assessmentDates(
  assessment: Pick<Assessment, "starts_on" | "ends_on">,
  format: (day: string) => string,
): string {
  const { starts_on: start, ends_on: end } = assessment;
  if (!start) return "—";
  if (!end || end === start) return format(start);
  const [from, to] = [format(start), format(end)];
  const [fromDay, fromMonth] = from.split(" ");
  const [toDay, toMonth] = to.split(" ");
  return fromMonth === toMonth ? `${fromDay} – ${toDay} ${toMonth}` : `${from} – ${to}`;
}

export const progressPercent = (progress: Assessment["progress"]) =>
  progress.expected > 0
    ? Math.min(100, Math.round((100 * progress.scored) / progress.expected))
    : 0;

export const weightLabel = (assessment: Pick<Assessment, "weight" | "component">) =>
  assessment.component === "none" || assessment.weight === null ? "—" : `${assessment.weight}%`;

// --- the gradebook ----------------------------------------------------------------------------

const MARK_WORDS: Record<string, string> = {
  ab: "absent",
  a: "absent",
  absent: "absent",
  ex: "exempt",
  e: "exempt",
  exempt: "exempt",
};
const MARK_TEXT: Record<string, string> = { absent: "AB", exempt: "EX" };

export const cellKey = (student: string, assessment: string) => `${student}:${assessment}`;

/** What a cell shows: "9", "AB", "EX" or "". */
export function cellText(score: { value: number | null; mark: string } | undefined): string {
  if (!score) return "";
  if (score.mark) return MARK_TEXT[score.mark] ?? score.mark;
  return score.value === null ? "" : String(score.value);
}

/** What a typed cell means. null = not a score ("abc", "-3"). */
export function parseCell(text: string): { value: number | null; mark: string } | null {
  const clean = text.trim().toLowerCase();
  if (!clean) return { value: null, mark: "" };
  const mark = MARK_WORDS[clean];
  if (mark) return { value: null, mark };
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  return { value: Number(clean), mark: "" };
}

export type CellProblem = "not_a_score" | "over_max" | null;

export function cellProblem(text: string, max: number): CellProblem {
  const parsed = parseCell(text);
  if (parsed === null) return "not_a_score";
  if (parsed.value !== null && parsed.value > max) return "over_max";
  return null;
}

/** The typed cells that differ from what's saved, as the API takes them (bad cells wait). */
export function scoreChanges(book: Gradebook, draft: Record<string, string>): ScoreChange[] {
  const changes: ScoreChange[] = [];
  for (const row of book.rows) {
    for (const column of book.columns) {
      const key = cellKey(row.student.id, column.id);
      const typed = draft[key];
      if (typed === undefined) continue;
      if (typed.trim().toLowerCase() === cellText(row.scores[column.id]).toLowerCase()) continue;
      const parsed = parseCell(typed);
      if (parsed === null) continue;
      changes.push({
        student: row.student.id,
        assessment: column.id,
        value: parsed.value,
        mark: parsed.mark,
      });
    }
  }
  return changes;
}

export function remarkChanges(
  book: Gradebook,
  remarks: Record<string, string>,
): Record<string, string> {
  const changed: Record<string, string> = {};
  for (const row of book.rows) {
    const typed = remarks[row.student.id];
    if (typed !== undefined && typed.trim() !== row.own_remark)
      changed[row.student.id] = typed.trim();
  }
  return changed;
}

/** After a save, drop the typed cells the server now holds (keep anything typed since). */
export function settle(
  draft: Record<string, string>,
  sent: Record<string, string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(draft)) if (sent[key] !== value) next[key] = value;
  return next;
}

/** "Class average 71.4 · highest 94 · lowest 57". */
export function summaryLine(summary: Gradebook["summary"]): string {
  if (summary.average === null) return `${summary.students} students · no totals yet`;
  return `Class average ${summary.average} · highest ${summary.highest} · lowest ${summary.lowest}`;
}

// --- the assessment form ----------------------------------------------------------------------

export interface AssessmentValues {
  name: string;
  kind: string;
  term: string;
  component: string;
  max_score: string;
  weight: string;
  subject: string;
  starts_on: string;
  ends_on: string;
  levels: string[];
  classes: string[];
}

export type AssessmentErrors = Partial<Record<keyof AssessmentValues, string>>;

export function assessmentValuesFrom(
  assessment: Assessment | null,
  term: string,
): AssessmentValues {
  return {
    name: assessment?.name ?? "",
    kind: assessment?.kind ?? "class_test",
    term,
    component: assessment?.component ?? "class",
    max_score: String(assessment?.max_score ?? 100),
    weight:
      assessment?.weight === null || assessment?.weight === undefined
        ? ""
        : String(assessment.weight),
    subject: assessment?.subject?.id ?? "",
    starts_on: assessment?.starts_on ?? "",
    ends_on: assessment?.ends_on ?? "",
    levels: [],
    classes: assessment?.classes.map((item) => item.id) ?? [],
  };
}

export function validateAssessment(
  values: AssessmentValues,
  term: { starts_on: string; ends_on: string; name: string },
  { needsSubject = false }: { needsSubject?: boolean } = {},
): AssessmentErrors {
  const errors: AssessmentErrors = {};
  if (!values.name.trim()) errors.name = "Give the assessment a name.";
  if (needsSubject && !values.subject) errors.subject = "Choose the subject this is for.";
  const max = Number(values.max_score);
  if (!/^\d+(\.\d+)?$/.test(values.max_score.trim()) || max < 1 || max > 1000)
    errors.max_score = "Enter a number from 1 to 1000.";
  if (values.weight.trim()) {
    const weight = Number(values.weight);
    if (values.component === "none")
      errors.weight = "An assessment that doesn’t count can’t have a weight.";
    else if (!/^\d+(\.\d+)?$/.test(values.weight.trim()) || weight > 100)
      errors.weight = "Enter a percentage from 0 to 100.";
  }
  if (values.starts_on && values.ends_on && values.ends_on < values.starts_on)
    errors.ends_on = "The last day can’t be before the first.";
  for (const field of ["starts_on", "ends_on"] as const) {
    const day = values[field];
    if (day && (day < term.starts_on || day > term.ends_on))
      errors[field] = `Choose a date in ${term.name}.`;
  }
  if (values.levels.length === 0 && values.classes.length === 0)
    errors.classes = "Choose at least one class.";
  return errors;
}

export function assessmentBody(
  values: AssessmentValues,
  status: "draft" | "open",
  editing: boolean,
) {
  return {
    name: values.name.trim(),
    kind: values.kind,
    component: values.component,
    max_score: Number(values.max_score),
    weight: values.weight.trim() && values.component !== "none" ? Number(values.weight) : null,
    subject: values.subject || null,
    starts_on: values.starts_on || null,
    ends_on: values.ends_on || values.starts_on || null,
    ...(values.levels.length > 0
      ? { levels: values.levels, classes: [] }
      : { classes: values.classes }),
    status,
    ...(editing ? {} : { term: values.term || undefined }),
  };
}

/** "Exam (70%)" from the default scale's weights. */
export function componentLabel(
  component: { key: string; label: string },
  weights: { class: number; exam: number } | null,
): string {
  if (!weights) return component.label;
  if (component.key === "class") return `${component.label} (${weights.class}%)`;
  if (component.key === "exam") return `${component.label} (${weights.exam}%)`;
  return component.label;
}

// --- the exam timetable (06/14) -----------------------------------------------------------------

/** The exam a timetable opens on: the term's first exam, else its first assessment. */
export function defaultAssessment(list: Pick<Assessment, "id" | "kind">[]): string {
  return (list.find((item) => item.kind === "exam") ?? list[0])?.id ?? "";
}

/** "JHS" from the API's "All JHS". */
export const groupLabel = (label: string) => label.replace(/^All /, "");

/** Level columns to show: every level of the chosen group; with "All levels", those with papers. */
export function columnsFor(data: Pick<ExamTimetable, "levels" | "rows">, group: string) {
  if (group) return data.levels;
  const used = new Set(data.rows.flatMap((row) => Object.keys(row.papers)));
  return data.levels.filter((level) => used.has(level.id));
}

export function venuesOf(papers: Pick<Paper, "venue">[]): string[] {
  return [...new Set(papers.map((paper) => paper.venue).filter(Boolean))].sort();
}

export const rowsAt = (rows: ExamTimetable["rows"], venue: string) =>
  venue ? rows.filter((row) => row.venues.includes(venue)) : rows;

export interface PaperValues {
  subject: string;
  levels: string[];
  date: string;
  starts_at: string;
  ends_at: string;
  venue: string;
  invigilators: string[];
}

export type PaperErrors = Partial<Record<keyof PaperValues, string>>;

export function paperValuesFrom(paper: Paper | null, start: string): PaperValues {
  return {
    subject: paper?.subject.id ?? "",
    levels: paper?.levels.map((level) => level.id) ?? [],
    date: paper?.date ?? start,
    starts_at: paper?.starts_at ?? "08:00",
    ends_at: paper?.ends_at ?? "10:00",
    venue: paper?.venue ?? "",
    invigilators: paper?.invigilators.map((person) => person.id) ?? [],
  };
}

export function validatePaper(
  values: PaperValues,
  term: { starts_on: string; ends_on: string; name: string },
): PaperErrors {
  const errors: PaperErrors = {};
  if (!values.subject) errors.subject = "Choose the subject.";
  if (values.levels.length === 0) errors.levels = "Choose who sits this paper.";
  if (!values.date) errors.date = "Choose the date.";
  else if (values.date < term.starts_on || values.date > term.ends_on)
    errors.date = `Choose a date in ${term.name}.`;
  if (!values.starts_at) errors.starts_at = "Enter the start time.";
  if (!values.ends_at) errors.ends_at = "Enter the end time.";
  else if (values.starts_at && values.ends_at <= values.starts_at)
    errors.ends_at = "Must be after the start time.";
  if (values.venue.trim().length > 60) errors.venue = "Up to 60 characters.";
  return errors;
}

export const paperBody = (values: PaperValues): PaperBody => ({
  ...values,
  venue: values.venue.trim(),
});
