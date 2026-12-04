import { ago } from "@/lib/format";

import type { ClassWeek, Lesson, Period, Problems } from "./api";

/** Timetable builder (06/04): the grid, its colours and what's said about it. */

export const slotKey = (day: number, period: string) => `${day}:${period}`;

export function lessonsBySlot(lessons: Lesson[]): Map<string, Lesson> {
  return new Map(lessons.map((lesson) => [slotKey(lesson.day, lesson.period), lesson]));
}

export function conflictsByLesson(problems: Problems | undefined): Map<number, string[]> {
  const found = new Map<number, string[]>();
  for (const conflict of problems?.conflicts ?? []) {
    found.set(conflict.lesson, [...(found.get(conflict.lesson) ?? []), conflict.message]);
  }
  return found;
}

const TONES = [
  "bg-accent-soft text-accent-ink",
  "bg-success-soft text-success-ink",
  "bg-info-soft text-info-ink",
  "bg-danger-soft text-danger-ink",
  "bg-neutral-soft text-neutral-ink",
  "bg-warning-soft text-warning-ink",
] as const;

/** Each subject keeps one colour wherever it appears (a stable hash of its id). */
export function subjectTone(subjectId: string): string {
  let hash = 0;
  for (const char of subjectId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length] ?? TONES[0];
}

export const isLessonPeriod = (period: Period) => period.kind === "lesson";

/** "Break", "Lunch", or the period's own label. */
export function periodLabel(period: Period, kinds: { key: string; label: string }[]): string {
  return period.label || kinds.find((kind) => kind.key === period.kind)?.label || period.kind;
}

/** "Mensah", or "—" when nobody teaches it. */
export const teacherShort = (lesson: Lesson) =>
  lesson.teacher?.last_name || lesson.teacher?.full_name || "—";

/** "Term 1 · Version 3 (draft)", "Term 1 · Published", "Term 1 · No timetable yet". */
export function versionLine(week: Pick<ClassWeek, "term" | "timetable">): string {
  const term = week.term.name;
  const timetable = week.timetable;
  if (!timetable) return `${term} · No timetable yet`;
  if (timetable.status === "draft") return `${term} · Version ${timetable.version} (draft)`;
  return `${term} · Version ${timetable.version}`;
}

/** The pill: "Draft · last saved 2 min ago", "Published 20 Nov", "Not started". */
export function statusPill(
  week: Pick<ClassWeek, "timetable">,
  now = new Date(),
): { tone: "warning" | "success" | "neutral"; text: string } {
  const timetable = week.timetable;
  if (!timetable) return { tone: "neutral", text: "Not started" };
  if (timetable.status === "draft") {
    return {
      tone: "warning",
      text: timetable.updated_at
        ? `Draft · last saved ${ago(timetable.updated_at, now).toLowerCase()}`
        : "Draft",
    };
  }
  return {
    tone: "success",
    text: timetable.published_at
      ? `Published ${ago(timetable.published_at, now).toLowerCase()}`
      : "Published",
  };
}

/** Today's school day (0 = Monday), or the first school day. */
export function startDay(days: { day: number }[], today = new Date()): number {
  const weekday = (today.getDay() + 6) % 7;
  return days.some((day) => day.day === weekday) ? weekday : (days[0]?.day ?? 0);
}

export type Held =
  | { kind: "new"; assignment: number; label: string }
  | { kind: "lesson"; lesson: number; label: string };

/** What dropping the held lesson on a slot does: place, move (or swap), or nothing. */
export function dropAction(held: Held, day: number, period: string, occupant: Lesson | undefined) {
  if (held.kind === "new") {
    return occupant ? null : ({ kind: "place", assignment: held.assignment, day, period } as const);
  }
  if (occupant?.id === held.lesson) return null;
  return { kind: "move", lesson: held.lesson, day, period } as const;
}

export interface PeriodRow {
  starts_at: string;
  ends_at: string;
  kind: string;
  label: string;
  id?: string;
}

/** The school day's checks (apps/timetable/rules.py: check_day). */
export function schoolDayProblems(days: number[], periods: PeriodRow[]): string[] {
  const problems: string[] = [];
  if (days.length === 0) problems.push("Choose at least one school day.");
  if (periods.length === 0) problems.push("Add at least one period.");
  if (periods.length > 0 && !periods.some((period) => period.kind === "lesson"))
    problems.push("Add at least one lesson period.");
  periods.forEach((period, index) => {
    if (!/^\d{2}:\d{2}$/.test(period.starts_at) || !/^\d{2}:\d{2}$/.test(period.ends_at)) {
      problems.push(`Period ${index + 1} needs a start and an end time.`);
    } else if (period.ends_at <= period.starts_at) {
      problems.push(`Period ${index + 1} must end after it starts.`);
    }
    const before = periods[index - 1];
    if (
      before &&
      /^\d{2}:\d{2}$/.test(before.ends_at) &&
      period.starts_at &&
      period.starts_at < before.ends_at
    ) {
      problems.push(
        `${period.starts_at} starts before the period before it ends (${before.ends_at}).`,
      );
    }
  });
  return problems;
}

/** A new period starts when the last one ends and lasts as long. */
export function nextPeriod(periods: PeriodRow[]): PeriodRow {
  const last = periods[periods.length - 1];
  if (!last || !/^\d{2}:\d{2}$/.test(last.ends_at))
    return { starts_at: "08:00", ends_at: "08:45", kind: "lesson", label: "" };
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const length = Math.max(15, minutes(last.ends_at) - minutes(last.starts_at));
  const start = minutes(last.ends_at);
  const end = Math.min(start + length, 23 * 60 + 59);
  const clock = (value: number) =>
    `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  return { starts_at: clock(start), ends_at: clock(end), kind: "lesson", label: "" };
}
