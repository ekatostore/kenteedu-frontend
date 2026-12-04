import { count } from "@/lib/format";

import type { PlanRow, PromotionCounts, PromotionPreview } from "./api";

/** Promote students (05/08): the plan on screen and what it adds up to. */

export const GRADUATE = "graduate";

export interface PromotionFilters {
  from: string;
  to: string;
  rule: string;
  pass: string;
}

export function promotionFiltersFrom(params: URLSearchParams): PromotionFilters {
  return {
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    rule: params.get("rule") === "by_results" ? "by_results" : "all_unless_marked",
    pass: params.get("pass") ?? "",
  };
}

export function promotionSearch(filters: PromotionFilters): string {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.rule !== "all_unless_marked") params.set("rule", filters.rule);
  if (filters.rule === "by_results" && filters.pass.trim()) params.set("pass", filters.pass.trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** A pass mark the API takes: 0 to 100. */
export function passMark(text: string): number | null {
  if (!text.trim()) return null;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

export function previewQuery(filters: PromotionFilters) {
  const mark = filters.rule === "by_results" ? passMark(filters.pass) : null;
  return {
    from_year: filters.from || undefined,
    to_year: filters.to || undefined,
    rule: filters.rule,
    pass_mark: mark === null ? undefined : String(mark),
  };
}

export interface PlanChoices {
  /** Class id → class id or "graduate", where the person changed it. */
  targets: Record<string, string>;
  /** Classes left out of this promotion. */
  excluded: string[];
}

export const targetOf = (row: PlanRow, choices: PlanChoices): string =>
  choices.targets[row.class.id] ?? row.promote_to ?? "";

export const isIncluded = (row: PlanRow, choices: PlanChoices): boolean =>
  !choices.excluded.includes(row.class.id);

/** The summary for the plan on screen: changing a class to "graduate" moves its count. */
export function planSummary(rows: PlanRow[], choices: PlanChoices): PromotionCounts {
  const totals = { promoted: 0, repeating: 0, graduating: 0, leaving: 0, total: 0 };
  for (const row of rows) {
    if (!isIncluded(row, choices)) continue;
    const moving = row.promoted + row.graduating;
    if (targetOf(row, choices) === GRADUATE) totals.graduating += moving;
    else totals.promoted += moving;
    totals.repeating += row.repeating;
    totals.leaving += row.leaving;
    totals.total += row.students;
  }
  return totals;
}

export function planProblems(rows: PlanRow[], choices: PlanChoices): string[] {
  const problems: string[] = [];
  const included = rows.filter((row) => isIncluded(row, choices));
  if (included.length === 0) problems.push("Choose at least one class.");
  for (const row of included) {
    const target = targetOf(row, choices);
    if (!target) problems.push(`Choose where ${row.class.name} moves to.`);
    else if (target === row.class.id) problems.push(`${row.class.name} can’t move into itself.`);
  }
  return problems;
}

export function promoteLabel(summary: PromotionCounts): string {
  const moving = summary.promoted + summary.graduating;
  return moving === 1 ? "Promote 1 student" : `Promote ${count(moving)} students`;
}

/** POST students/promotion/: every included class with its destination. */
export function promotionInput(
  preview: PromotionPreview,
  choices: PlanChoices,
  options: { rule: string; pass: string; keepClassTeachers: boolean; notifyGuardians: boolean },
) {
  const included = preview.classes.filter((row) => isIncluded(row, choices));
  const mark = options.rule === "by_results" ? passMark(options.pass) : null;
  return {
    from_year: preview.from_year.id,
    to_year: preview.to_year?.id ?? "",
    rule: options.rule,
    ...(options.rule === "by_results" ? { pass_mark: mark } : {}),
    targets: Object.fromEntries(included.map((row) => [row.class.id, targetOf(row, choices)])),
    include: included.map((row) => row.class.id),
    keep_class_teachers: options.keepClassTeachers,
    notify_guardians: options.notifyGuardians,
  };
}

export const MARK_OUTCOMES = [
  { value: "repeat", label: "Repeat the year" },
  { value: "leave", label: "Leaving the school" },
  { value: "promote", label: "Promote anyway" },
] as const;

export const MARK_TONE: Record<string, "warning" | "neutral" | "success"> = {
  repeat: "warning",
  leave: "neutral",
  promote: "success",
};
