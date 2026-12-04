import { parseDay } from "@/lib/format";

/** Wording and small sums for the dashboards (04/01–05). */

/** "08:00:00" → "08:00". */
export function hm(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 5);
}

/** The green date tile: "NOV" over "27". */
export function dateTile(value: string): { month: string; day: string } {
  const date = parseDay(value);
  return {
    month: date.toLocaleDateString("en-GH", { month: "short" }).toUpperCase(),
    day: String(date.getDate()).padStart(2, "0"),
  };
}

/** "Fri · Main Hall · 10:00", or "Tue · All classes". */
export function calendarLine(item: {
  date: string;
  time?: string | null;
  location: string;
  detail: string;
}): string {
  const weekday = parseDay(item.date).toLocaleDateString("en-GH", { weekday: "short" });
  const parts = [weekday, item.location || (item.time ? "" : item.detail), hm(item.time)];
  return parts.filter(Boolean).join(" · ");
}

/** "96.4%", or "—" before anything is counted. */
export function percent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return "—";
  return `${Number.isInteger(rate) ? rate : rate.toFixed(1)}%`;
}

/** The attendance target is 95%; below it the bar turns gold (04/01). */
export const ATTENDANCE_TARGET = 95;

export type Tone = "success" | "accent" | "neutral" | "info" | "warning";

const LESSON_STATES: Record<string, { label: string; tone: Tone }> = {
  attendance_taken: { label: "Attendance taken", tone: "success" },
  done: { label: "Done", tone: "success" },
  now: { label: "Now", tone: "accent" },
  next: { label: "Next", tone: "neutral" },
  upcoming: { label: "Upcoming", tone: "neutral" },
  later: { label: "Later", tone: "neutral" },
};

export function lessonBadge(state: string): { label: string; tone: Tone } {
  return LESSON_STATES[state] ?? { label: state, tone: "neutral" };
}

/** "3 of 38" → "3rd of 38". */
export function ordinalPosition(position: string | null): string | null {
  if (!position) return null;
  const match = /^(\d+)(.*)$/.exec(position.trim());
  if (!match) return position;
  const n = Number(match[1]);
  const tens = n % 100;
  const endings: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
  const suffix = tens >= 11 && tens <= 13 ? "th" : (endings[n % 10] ?? "th");
  return `${n}${suffix}${match[2]}`;
}

/** The buttons in a dashboard's dark header. */
export function actionLink(
  key: string,
  schoolClass?: { id: string; name: string } | null,
): { label: string; href: string } | null {
  switch (key) {
    case "take_attendance":
      return schoolClass
        ? {
            label: `Take attendance · ${schoolClass.name}`,
            href: `/attendance?class=${encodeURIComponent(schoolClass.id)}`,
          }
        : { label: "Take attendance", href: "/attendance" };
    case "new_admission":
      return { label: "New admission", href: "/students/new" };
    case "post_announcement":
      return { label: "Post announcement", href: "/announcements" };
    case "open_gradebook":
      return { label: "Open gradebook", href: "/exams/gradebook" };
    default:
      return null;
  }
}

/** "18 of 40 scored" as a share of the bar. */
export function share(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((100 * part) / whole)));
}
