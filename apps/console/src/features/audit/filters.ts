import { clock, dayMonth } from "@/lib/format";

/** The audit log's filters, kept in the address (?q=…&who=…&category=…&since=…&until=…&page=2). */
export interface AuditFilters {
  q: string;
  /** "" anyone, "system", or a team member's id. */
  who: string;
  category: string;
  /** YYYY-MM-DD, inclusive. */
  since: string;
  until: string;
  page: number;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function day(value: string | null): string {
  return value && DAY.test(value) ? value : "";
}

export function auditFiltersFrom(params: URLSearchParams): AuditFilters {
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "",
    who: params.get("who") ?? "",
    category: params.get("category") ?? "",
    since: day(params.get("since")),
    until: day(params.get("until")),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function auditSearch(filters: AuditFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.who) params.set("who", filters.who);
  if (filters.category) params.set("category", filters.category);
  if (filters.since) params.set("since", filters.since);
  if (filters.until) params.set("until", filters.until);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The API's query for these filters (the list and the CSV export use the same one). */
export function auditQuery(filters: AuditFilters) {
  return {
    q: filters.q.trim() || undefined,
    who: filters.who || undefined,
    category: filters.category || undefined,
    since: filters.since || undefined,
    until: filters.until || undefined,
  };
}

/** "From" after "To" would only ever find nothing, so say so instead. */
export function rangeProblem(filters: Pick<AuditFilters, "since" | "until">): string | null {
  if (filters.since && filters.until && filters.since > filters.until) {
    return "“From” is after “To”. Change one of the dates.";
  }
  return null;
}

/**
 * The API's category list also covers a school's own audit log (attendance, exams…).
 * None of those happen on the platform, so the console's "Action" filter leaves them out.
 */
const SCHOOL_ONLY = new Set([
  "users",
  "roles",
  "account",
  "academics",
  "students",
  "staff",
  "guardians",
  "timetable",
  "attendance",
  "exams",
  "communication",
]);

export function platformCategories<T extends { key: string }>(categories: T[]): T[] {
  return categories.filter((category) => !SCHOOL_ONLY.has(category.key));
}

type Tone = "success" | "warning" | "info" | "danger" | "neutral";

/** Words in an action ("school.migration_failed") that mean something was taken away or broke. */
const DANGER_WORDS = new Set([
  "failed",
  "locked",
  "suspended",
  "deactivated",
  "revoked",
  "voided",
  "reversed",
  "deleted",
  "removed",
]);
const DANGER_VERBS = new Set(["read_only", "two_step_reset"]);

/** The "Action" badge on 02/17: red for things that took something away, then by category. */
export function actionTone(event: { action: string; category: string }): Tone {
  const verb = event.action.split(".").pop() ?? "";
  if (DANGER_VERBS.has(verb) || verb.split("_").some((word) => DANGER_WORDS.has(word))) {
    return "danger";
  }
  switch (event.category) {
    case "created":
      return "success";
    case "support_sign_in":
    case "databases":
      return "warning";
    case "payments":
      return "info";
    default:
      return "neutral";
  }
}

const TARGETS: Record<string, string> = {
  "tenancy.school": "School",
  "tenancy.plan": "Plan",
  "billing.invoice": "Invoice",
  "billing.payment": "Receipt",
  "billing.addon": "Add-on",
  "onboarding.onboardingrequest": "Request",
};

/** "School · Kasoa Heights School", "Invoice · KE-2026-0320"; other targets as the API names them. */
export function targetText(event: { target_type: string; target_label: string }): string {
  const kind = TARGETS[event.target_type];
  if (!event.target_label) return "—";
  return kind ? `${kind} · ${event.target_label}` : event.target_label;
}

/** "25 Nov 10:42", with the year when it isn't this year. */
export function auditWhen(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const year = date.getFullYear() === now.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${dayMonth(date)}${year} ${clock(date)}`;
}
