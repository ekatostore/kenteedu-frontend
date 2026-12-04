/**
 * Wizard step 2 (03/04): the academic year, its terms and the grading scale. The checks are
 * the API's (backend apps/academics/rules.py), so problems show before saving.
 */

export interface TermValues {
  name: string;
  starts_on: string;
  ends_on: string;
  break_starts_on: string;
  break_ends_on: string;
}

export interface YearValues {
  name: string;
  starts_on: string;
  ends_on: string;
  terms: TermValues[];
  preset: string;
  class_score_weight: number;
  exam_weight: number;
}

export type YearErrors = Record<string, string>;

export const MAX_TERMS = 4;

/** Calendar dates as "2026-09-08" (no time zone: Ghana is GMT all year). */
function day(year: number, month: number, date: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

export function termName(index: number): string {
  return `Term ${index + 1}`;
}

export function emptyTerm(index: number): TermValues {
  return {
    name: termName(index),
    starts_on: "",
    ends_on: "",
    break_starts_on: "",
    break_ends_on: "",
  };
}

/**
 * A starting point like 03/04's: September to July with three terms. From August the year
 * starting this September; before that, the one that started last September.
 */
export function suggestYear(today: Date): YearValues {
  const first = today.getUTCMonth() >= 7 ? today.getUTCFullYear() : today.getUTCFullYear() - 1;
  const next = first + 1;
  return {
    name: `${first}/${next}`,
    starts_on: day(first, 9, 8),
    ends_on: day(next, 7, 23),
    terms: [
      { ...emptyTerm(0), starts_on: day(first, 9, 8), ends_on: day(first, 12, 18) },
      { ...emptyTerm(1), starts_on: day(next, 1, 12), ends_on: day(next, 4, 2) },
      { ...emptyTerm(2), starts_on: day(next, 4, 27), ends_on: day(next, 7, 23) },
    ],
    preset: "ges_basic",
    class_score_weight: 30,
    exam_weight: 70,
  };
}

/** Grow or shrink the list of terms, keeping the dates already typed. */
export function withTermCount(terms: TermValues[], count: number): TermValues[] {
  const wanted = Math.max(1, Math.min(MAX_TERMS, count));
  if (terms.length >= wanted) return terms.slice(0, wanted);
  return [
    ...terms,
    ...Array.from({ length: wanted - terms.length }, (_, i) => emptyTerm(terms.length + i)),
  ];
}

/** Remove one term; the others keep their dates, and "Term N" names are renumbered. */
export function withoutTerm(terms: TermValues[], index: number): TermValues[] {
  return terms
    .filter((_, i) => i !== index)
    .map((term, i) => (/^Term \d+$/.test(term.name) ? { ...term, name: termName(i) } : term));
}

const YEAR_NAME = /^(\d{4})\/(\d{4})$/;

export function validateYear(values: YearValues): YearErrors {
  const errors: YearErrors = {};
  const match = YEAR_NAME.exec(values.name.trim());
  if (!match) errors.name = "Write the year like 2026/2027.";
  else if (Number(match[2]) !== Number(match[1]) + 1) {
    errors.name = "Use two years in a row, like 2026/2027.";
  }
  if (!values.starts_on) errors.starts_on = "Enter the day the year starts.";
  if (!values.ends_on) errors.ends_on = "Enter the day the year ends.";
  if (values.starts_on && values.ends_on && values.ends_on <= values.starts_on) {
    errors.ends_on = "The year must end after it starts.";
  }
  if (values.terms.length === 0) errors.terms = "Add at least one term.";

  values.terms.forEach((term, index) => {
    const key = `terms.${index}`;
    const name = term.name.trim() || termName(index);
    if (!term.starts_on) errors[`${key}.starts_on`] = `Enter when ${name} starts.`;
    if (!term.ends_on) errors[`${key}.ends_on`] = `Enter when ${name} ends.`;
    if (term.starts_on && term.ends_on) {
      if (term.ends_on <= term.starts_on) {
        errors[`${key}.ends_on`] = `${name} must end after it starts.`;
      } else if (
        (values.starts_on && term.starts_on < values.starts_on) ||
        (values.ends_on && term.ends_on > values.ends_on)
      ) {
        errors[`${key}.starts_on`] = `${name} must be inside the academic year.`;
      }
      const previous = values.terms[index - 1];
      if (previous?.ends_on && term.starts_on <= previous.ends_on && !errors[`${key}.starts_on`]) {
        errors[`${key}.starts_on`] =
          `${name} must start after ${previous.name || termName(index - 1)} ends.`;
      }
    }
    const from = term.break_starts_on;
    const to = term.break_ends_on;
    if (Boolean(from) !== Boolean(to)) {
      errors[`${key}.break`] = "Give both dates of the mid-term break, or neither.";
    } else if (from && to) {
      if (to < from) errors[`${key}.break`] = "The mid-term break must end after it starts.";
      else if ((term.starts_on && from < term.starts_on) || (term.ends_on && to > term.ends_on)) {
        errors[`${key}.break`] = "The mid-term break must be inside the term.";
      }
    }
  });

  if (values.class_score_weight + values.exam_weight !== 100) {
    errors.weights = "The class score and exam weights must add up to 100%.";
  }
  return errors;
}

/** The body for PUT setup/academic-year/. */
export function yearInput(values: YearValues) {
  return {
    year: {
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
    },
    grading: {
      preset: values.preset,
      class_score_weight: values.class_score_weight,
      exam_weight: values.exam_weight,
    },
  };
}

/** "26 – 30 Oct", or "Not set". */
export function breakText(term: Pick<TermValues, "break_starts_on" | "break_ends_on">): string {
  if (!term.break_starts_on || !term.break_ends_on) return "Not set";
  const from = new Date(`${term.break_starts_on}T00:00:00Z`);
  const to = new Date(`${term.break_ends_on}T00:00:00Z`);
  const month = (date: Date) =>
    date.toLocaleDateString("en-GH", { month: "short", timeZone: "UTC" });
  return month(from) === month(to)
    ? `${from.getUTCDate()} – ${to.getUTCDate()} ${month(to)}`
    : `${from.getUTCDate()} ${month(from)} – ${to.getUTCDate()} ${month(to)}`;
}
