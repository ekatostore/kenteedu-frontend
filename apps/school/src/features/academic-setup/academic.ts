import type { AcademicYear } from "@/features/setup/api";
import { suggestYear, termName, type YearValues } from "@/features/setup/year-form";
import { dayMonth, parseDay } from "@/lib/format";

import type { Band, Presets, Scale } from "./api";

/** Academic setup (06/01, 06/15): years, terms and grading scales. */

export const ACADEMIC_TABS = [
  { key: "years", label: "Years & terms", href: "/academic-setup" },
  { key: "departments", label: "Departments", href: "/academic-setup/departments" },
  { key: "grading", label: "Grading scales", href: "/academic-setup/grading" },
] as const;

export type AcademicTab = (typeof ACADEMIC_TABS)[number]["key"];

// --- years ------------------------------------------------------------------------------------

export const YEAR_BADGE: Record<string, { tone: "success" | "info" | "neutral"; label: string }> = {
  current: { tone: "success", label: "Current" },
  draft: { tone: "info", label: "Next · draft" },
  closed: { tone: "neutral", label: "Closed · read-only" },
  archived: { tone: "neutral", label: "Archived" },
};

/** Closed and archived years are read-only (the API refuses changes). */
export const isEditable = (year: Pick<AcademicYear, "status">) =>
  year.status === "current" || year.status === "draft";

/** "8 Sep 2026 – 23 Jul 2027" */
export function yearDates(year: Pick<AcademicYear, "starts_on" | "ends_on">): string {
  const from = parseDay(year.starts_on);
  const to = parseDay(year.ends_on);
  return `${dayMonth(from)} ${from.getFullYear()} – ${dayMonth(to)} ${to.getFullYear()}`;
}

/** "8 Sep – 18 Dec" */
export function termDates(term: { starts_on: string; ends_on: string }): string {
  return `${dayMonth(term.starts_on)} – ${dayMonth(term.ends_on)}`;
}

export type TermState = "past" | "now" | "next";

/** Today is "YYYY-MM-DD" in Ghana time (GMT). */
export function termState(term: { starts_on: string; ends_on: string }, today: string): TermState {
  if (today > term.ends_on) return "past";
  if (today >= term.starts_on) return "now";
  return "next";
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The year to show terms for: the current one, else the newest. */
export function focusYear(years: AcademicYear[]): AcademicYear | undefined {
  return years.find((year) => year.status === "current") ?? newest(years);
}

function newest(years: AcademicYear[]): AcademicYear | undefined {
  return [...years].sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0];
}

/** A new year starts where 03/04's suggestion would, the September after the newest year. */
export function newYearValues(years: AcademicYear[], today: Date): YearValues {
  const latest = newest(years);
  if (!latest) return suggestYear(today);
  const next = parseDay(latest.starts_on).getFullYear() + 1;
  return suggestYear(new Date(Date.UTC(next, 8, 1)));
}

export function yearValuesFrom(year: AcademicYear): YearValues {
  return {
    name: year.name,
    starts_on: year.starts_on,
    ends_on: year.ends_on,
    terms: year.terms.map((term) => ({
      name: term.name,
      starts_on: term.starts_on,
      ends_on: term.ends_on,
      break_starts_on: term.break_starts_on ?? "",
      break_ends_on: term.break_ends_on ?? "",
    })),
    // Grading lives on its own tab here; the shared checks want weights that add up.
    preset: "",
    class_score_weight: 30,
    exam_weight: 70,
  };
}

/** POST years/ or PUT years/<id>/. */
export function yearBody(values: YearValues) {
  return {
    name: values.name.trim(),
    starts_on: values.starts_on,
    ends_on: values.ends_on,
    terms: values.terms.map((term, index) => ({
      name: term.name.trim() || termName(index),
      starts_on: term.starts_on,
      ends_on: term.ends_on,
      break_starts_on: term.break_starts_on || null,
      break_ends_on: term.break_ends_on || null,
    })),
  };
}

// --- grading scales -----------------------------------------------------------------------------

export interface BandValues {
  grade: string;
  low: string;
  high: string;
  interpretation: string;
  remark: string;
}

export interface ScaleValues {
  name: string;
  template: string;
  levels: string[];
  bands: BandValues[];
  class_score_weight: number;
  exam_weight: number;
  rounding: string;
  is_default: boolean;
}

const bandValues = (band: Band): BandValues => ({
  grade: band.grade,
  low: String(band.low),
  high: String(band.high),
  interpretation: band.interpretation,
  remark: band.remark,
});

export function scaleValuesFrom(scale: Scale): ScaleValues {
  return {
    name: scale.name,
    template: scale.template,
    levels: scale.levels.map((level) => level.id),
    bands: scale.bands.map(bandValues),
    class_score_weight: scale.class_score_weight,
    exam_weight: scale.exam_weight,
    rounding: scale.rounding,
    is_default: scale.is_default,
  };
}

export function scaleValuesFromPreset(
  preset: Presets["presets"][number],
  existing: string[],
): ScaleValues {
  let name = preset.name;
  for (
    let copy = 2;
    existing.some((other) => other.toLowerCase() === name.toLowerCase());
    copy += 1
  ) {
    name = `${preset.name} (${copy})`;
  }
  return {
    name,
    template: preset.template,
    levels: [],
    bands: preset.bands.map(bandValues),
    class_score_weight: preset.class_score_weight,
    exam_weight: preset.exam_weight,
    rounding: "nearest",
    is_default: false,
  };
}

export const emptyBand = (): BandValues => ({
  grade: "",
  low: "",
  high: "",
  interpretation: "",
  remark: "",
});

const whole = (text: string): number | null =>
  /^\d{1,3}$/.test(text.trim()) ? Number(text) : null;

/** The API's checks (apps/academics/rules.py): 0–100 covered once, weights add up to 100. */
export function scaleProblems(values: ScaleValues): string[] {
  const problems: string[] = [];
  if (!values.name.trim()) problems.push("Give the scale a name.");
  if (values.bands.length === 0) problems.push("Add at least one grade.");
  const seen = new Set<string>();
  const ranges: { grade: string; low: number; high: number }[] = [];
  for (const band of values.bands) {
    const grade = band.grade.trim();
    if (!grade) problems.push("Every grade needs a label.");
    else if (seen.has(grade.toLowerCase())) problems.push(`Grade ${grade} is listed twice.`);
    seen.add(grade.toLowerCase());
    const low = whole(band.low);
    const high = whole(band.high);
    if (low === null || high === null || low > high || high > 100) {
      problems.push(`Grade ${grade || "?"}: use scores from 0 to 100, lowest first.`);
    } else {
      ranges.push({ grade, low, high });
    }
  }
  if (problems.length === 0 && ranges.length > 0) {
    const ordered = [...ranges].sort((a, b) => a.low - b.low);
    const first = ordered[0];
    const last = ordered[ordered.length - 1];
    if (first && first.low !== 0) problems.push(`No grade covers 0 – ${first.low - 1}.`);
    if (last && last.high !== 100) problems.push(`No grade covers ${last.high + 1} – 100.`);
    for (let index = 1; index < ordered.length; index += 1) {
      const lower = ordered[index - 1];
      const upper = ordered[index];
      if (!lower || !upper) continue;
      if (upper.low <= lower.high)
        problems.push(`Grades ${lower.grade} and ${upper.grade} overlap.`);
      else if (upper.low > lower.high + 1)
        problems.push(`No grade covers ${lower.high + 1} – ${upper.low - 1}.`);
    }
  }
  if (values.class_score_weight + values.exam_weight !== 100) {
    problems.push("The class score and exam weights must add up to 100%.");
  }
  return problems;
}

export function scaleBody(values: ScaleValues) {
  return {
    name: values.name.trim(),
    template: values.template,
    class_score_weight: values.class_score_weight,
    exam_weight: values.exam_weight,
    rounding: values.rounding,
    is_default: values.is_default,
    levels: values.levels,
    bands: values.bands.map((band) => ({
      grade: band.grade.trim(),
      low: Number(band.low),
      high: Number(band.high),
      interpretation: band.interpretation.trim(),
      remark: band.remark.trim(),
    })),
  };
}

/** "Primary 1 – JHS 3", "Kindergarten 1", or "Not in use". Levels come in school order. */
export function levelsLabel(names: string[]): string {
  if (names.length === 0) return "Not in use";
  if (names.length === 1) return names[0] ?? "";
  return `${names[0]} – ${names[names.length - 1]}`;
}

export const WEIGHTS = Array.from({ length: 21 }, (_, index) => index * 5);
