import type { Lesson, Note, NoteOptions } from "./api";

/** Lesson notes: what the pages share that needs no React (tested in lesson-notes.test.ts). */

export const STATUS_TONE: Record<string, "neutral" | "info" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  submitted: "info",
  approved: "success",
  returned: "warning",
  missing: "danger",
};

export const OVERVIEW_LABEL: Record<string, string> = {
  approved: "Approved",
  submitted: "Waiting for review",
  returned: "Sent back",
  missing: "Not submitted",
};

/** The NaCCA parts of a note, in the order teachers write them. */
export const CURRICULUM_FIELDS = [
  { key: "strand", label: "Strand", rows: 0, hint: "e.g. Number" },
  { key: "sub_strand", label: "Sub-strand", rows: 0, hint: "e.g. Fractions" },
  { key: "content_standard", label: "Content standard", rows: 3, hint: "With its code." },
  {
    key: "indicators",
    label: "Learning indicators",
    rows: 3,
    hint: "With their codes, e.g. B7.1.3.1.1",
  },
  {
    key: "performance_indicators",
    label: "Performance indicators (objectives)",
    rows: 3,
    hint: "By the end of the week, learners can…",
  },
  { key: "core_competencies", label: "Core competencies", rows: 2, hint: "" },
  { key: "key_words", label: "Key words", rows: 0, hint: "Separate them with commas." },
  {
    key: "materials",
    label: "Teaching and learning materials (TLMs)",
    rows: 2,
    hint: "",
  },
  { key: "references", label: "References", rows: 2, hint: "Textbooks and pages." },
] as const;

export type CurriculumKey = (typeof CURRICULUM_FIELDS)[number]["key"];

export const LESSON_PHASES = [
  { key: "starter", label: "Phase 1: Starter", hint: "Getting learners ready (about 10 minutes)." },
  { key: "main", label: "Phase 2: New learning", hint: "Main activities, step by step." },
  { key: "reflection", label: "Phase 3: Reflection", hint: "Plenary: what learners took away." },
  { key: "assessment", label: "Assessment", hint: "Class exercise, questions or homework." },
] as const;

export type NoteValues = Record<CurriculumKey, string> & {
  week_starting: string;
  subject: string;
  classes: string[];
  subject_notes: string;
  lessons: Lesson[];
};

export type NoteErrors = Partial<Record<keyof NoteValues | "submit", string>>;

export function emptyLesson(date = ""): Lesson {
  return { date, duration: "", starter: "", main: "", reflection: "", assessment: "" };
}

export function valuesFrom(
  note: Note | null,
  defaults: { week?: string; subject?: string; classes?: string[] } = {},
): NoteValues {
  return {
    week_starting: note?.week.starts_on ?? defaults.week ?? "",
    subject: note?.subject.id ?? defaults.subject ?? "",
    classes: note?.classes.map((item) => item.id) ?? defaults.classes ?? [],
    strand: note?.strand ?? "",
    sub_strand: note?.sub_strand ?? "",
    content_standard: note?.content_standard ?? "",
    indicators: note?.indicators ?? "",
    performance_indicators: note?.performance_indicators ?? "",
    core_competencies: note?.core_competencies ?? "",
    key_words: note?.key_words ?? "",
    materials: note?.materials ?? "",
    references: note?.references ?? "",
    subject_notes: note?.subject_notes ?? "",
    lessons: note?.lessons.length ? note.lessons : [emptyLesson()],
  };
}

/** What can be checked before saving (the API checks the rest). */
export function validateNote(values: NoteValues): NoteErrors {
  const errors: NoteErrors = {};
  if (!values.week_starting) errors.week_starting = "Choose the week.";
  if (!values.subject) errors.subject = "Choose the subject.";
  if (values.classes.length === 0) errors.classes = "Choose at least one class.";
  const days = new Set(weekDays(values.week_starting).map((day) => day.value));
  if (values.lessons.some((lesson) => lesson.date && !days.has(lesson.date)))
    errors.lessons = "Each lesson’s day must be in the chosen week.";
  return errors;
}

export function noteBody(values: NoteValues): Record<string, unknown> {
  const { lessons, ...rest } = values;
  return {
    ...rest,
    // Leave out lessons with nothing written in them.
    lessons: lessons.filter((lesson) => Object.values(lesson).some((value) => value.trim())),
  };
}

function addDays(day: string, days: number): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (date ?? 1) + days));
}

const iso = (date: Date) => date.toISOString().slice(0, 10);

/** Monday to Saturday of the week, for the lessons' Day picker. */
export function weekDays(weekStarting: string): { value: string; label: string }[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStarting)) return [];
  return [0, 1, 2, 3, 4, 5].map((offset) => {
    const date = addDays(weekStarting, offset);
    return {
      value: iso(date),
      label: date.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
    };
  });
}

export function shiftWeek(weekStarting: string, weeks: number): string {
  return iso(addDays(weekStarting, weeks * 7));
}

/** "Fri 27 Nov" */
export function shortDate(day: string): string {
  return addDays(day, 0).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** The line under a note's title about its deadline. */
export function dueLine(note: {
  status: string;
  due_on: string;
  overdue: boolean;
  submitted_late: boolean;
}): string {
  if (note.status === "draft" || note.status === "returned")
    return note.overdue
      ? `Overdue · was due ${shortDate(note.due_on)}`
      : `Due ${shortDate(note.due_on)}`;
  return note.submitted_late ? "Submitted late" : "Submitted on time";
}

/** The week to open first: this week if it's in the term, else the term's first. */
export function defaultWeek(options: NoteOptions): string {
  const found = options.weeks.find((week) => week.starts_on === options.this_week);
  return found?.starts_on ?? options.weeks[0]?.starts_on ?? "";
}
