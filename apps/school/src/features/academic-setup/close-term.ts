import type { AcademicYear } from "@/features/setup/api";

import type { CloseCheck, CloseScreen } from "./api";

/** Close term & start the next (06/12): Checks → Carry over → Confirm. */

export const CLOSE_STEPS = [
  { key: "checks", label: "Checks" },
  { key: "carry", label: "Carry over" },
  { key: "confirm", label: "Confirm" },
] as const;

export type CloseStep = (typeof CLOSE_STEPS)[number]["key"];

/** The term to close next: the current year's first open term (the API closes them in order). */
export function termToClose(years: AcademicYear[]) {
  const current = years.find((year) => year.status === "current");
  const term = current?.terms.find((item) => !item.closed_at);
  return current && term ? { year: current, term } : null;
}

/** Only the latest closed term of the current year can be reopened (the API's rule). */
export function termToReopen(years: AcademicYear[]) {
  const current = years.find((year) => year.status === "current");
  const closed = current?.terms.filter((item) => item.closed_at) ?? [];
  return closed[closed.length - 1] ?? null;
}

export const warningsIn = (checks: CloseCheck[]) =>
  checks.filter((check) => check.state !== "done");

/** Check actions whose pages exist in this app. */
const BUILT = ["/attendance", "/exams", "/report-cards", "/fees"];
export const builtLink = (link: string) =>
  BUILT.some((path) => link === path || link.startsWith(`${path}/`));

/** Draft years that start after the current one: where a year-end close can go. */
export function nextYears(years: AcademicYear[]): AcademicYear[] {
  const current = years.find((year) => year.status === "current");
  return years
    .filter((year) => year.status === "draft" && (!current || year.starts_on > current.starts_on))
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on));
}

export interface CarryValues {
  starts_on: string;
  ends_on: string;
  year: string;
  keep_timetable: boolean;
  keep_teachers: boolean;
}

export type CarryErrors = Partial<Record<"starts_on" | "ends_on" | "year", string>>;

export function carryValuesFrom(screen: CloseScreen, drafts: AcademicYear[]): CarryValues {
  return {
    starts_on: screen.next_term?.starts_on ?? "",
    ends_on: screen.next_term?.ends_on ?? "",
    year: drafts[0]?.id ?? "",
    keep_timetable: true,
    keep_teachers: true,
  };
}

export function validateCarry(values: CarryValues, screen: CloseScreen): CarryErrors {
  const errors: CarryErrors = {};
  if (screen.is_last_term) {
    if (!values.year) errors.year = "Choose the new academic year.";
    return errors;
  }
  if (!values.starts_on) errors.starts_on = "Enter the day the next term starts.";
  else if (values.starts_on <= screen.term.ends_on)
    errors.starts_on = `Must be after ${screen.term.name} ends.`;
  if (!values.ends_on) errors.ends_on = "Enter the day the next term ends.";
  else if (values.starts_on && values.ends_on <= values.starts_on)
    errors.ends_on = "Must be after the start.";
  return errors;
}

/** POST terms/<id>/close/. Warnings were seen on the Checks step, so they're closed anyway. */
export function closeBody(values: CarryValues, screen: CloseScreen) {
  const force = warningsIn(screen.checks).length > 0;
  const keep = { keep_timetable: values.keep_timetable, keep_teachers: values.keep_teachers };
  if (screen.is_last_term) return { force, ...keep, next_year: { id: values.year } };
  return { force, ...keep, starts_on: values.starts_on, ends_on: values.ends_on };
}
