type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand" | "accent";

function page(params: URLSearchParams): number {
  const value = Number(params.get("page"));
  return Number.isInteger(value) && value > 0 ? value : 1;
}

function day(value: string | null): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function search(entries: [string, string | number][]): string {
  const params = new URLSearchParams();
  for (const [key, value] of entries) {
    if (key === "page" ? Number(value) > 1 : String(value).trim()) {
      params.set(key, String(value).trim());
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export interface AuditFilters {
  q: string;
  who: string;
  category: string;
  since: string;
  until: string;
  page: number;
}

export function auditFiltersFrom(params: URLSearchParams): AuditFilters {
  return {
    q: params.get("q") ?? "",
    who: params.get("who") ?? "",
    category: params.get("category") ?? "",
    since: day(params.get("since")),
    until: day(params.get("until")),
    page: page(params),
  };
}

export function auditSearch(filters: AuditFilters): string {
  return search([
    ["q", filters.q],
    ["who", filters.who],
    ["category", filters.category],
    ["since", filters.since],
    ["until", filters.until],
    ["page", filters.page],
  ]);
}

export function auditQuery(filters: AuditFilters, { withPage = true } = {}) {
  return {
    q: filters.q.trim() || undefined,
    who: filters.who || undefined,
    category: filters.category || undefined,
    since: filters.since || undefined,
    until: filters.until || undefined,
    page: withPage && filters.page > 1 ? filters.page : undefined,
  };
}

export function datesProblem(filters: Pick<AuditFilters, "since" | "until">): string | null {
  if (filters.since && filters.until && filters.since > filters.until) {
    return "The start date is after the end date.";
  }
  return null;
}

const DANGER = [
  "deleted",
  "purged",
  "removed",
  "cancelled",
  "reversed",
  "revoked",
  "suspended",
  "locked_out",
  "sign_in_failed",
  "unpublished",
  "discarded",
  "returned",
  "unlinked",
];
const SUCCESS = [
  "created",
  "added",
  "enrolled",
  "invited",
  "joined",
  "accepted",
  "restored",
  "reactivated",
  "approved",
  "recorded",
];
const PUBLISHED = ["published", "launched", "generated", "promoted"];
const SENT = ["sent", "scheduled", "emailed", "exported", "downloaded", "printed"];

export function actionTone(action: string, category = ""): Tone {
  const verb = action.slice(action.indexOf(".") + 1);
  const has = (words: string[]) => words.some((word) => verb.includes(word));
  if (has(DANGER)) return "danger";
  if (category === "sign_in") return "neutral";
  if (has(PUBLISHED)) return "accent";
  if (has(SUCCESS)) return "success";
  if (has(SENT)) return "info";
  if (category === "settings") return "warning";
  return "neutral";
}

export function keptLine(years: number): string {
  return `Kept for ${years} year${years === 1 ? "" : "s"}`;
}

export interface BinFilters {
  q: string;
  type: string;
  page: number;
}

export function binFiltersFrom(params: URLSearchParams): BinFilters {
  return { q: params.get("q") ?? "", type: params.get("type") ?? "", page: page(params) };
}

export function binSearch(filters: BinFilters): string {
  return search([
    ["q", filters.q],
    ["type", filters.type],
    ["page", filters.page],
  ]);
}

export function binQuery(filters: BinFilters) {
  return {
    q: filters.q.trim() || undefined,
    type: filters.type || undefined,
    page: filters.page > 1 ? filters.page : undefined,
  };
}

export function removedIn(daysLeft: number): string {
  if (daysLeft <= 0) return "Today";
  return `${daysLeft} day${daysLeft === 1 ? "" : "s"}`;
}

export function removedTone(daysLeft: number): Tone {
  if (daysLeft <= 7) return "danger";
  if (daysLeft <= 14) return "warning";
  return "neutral";
}

export function linkedLine(linked: number): string {
  if (linked <= 0) return "";
  return `With ${linked} linked record${linked === 1 ? "" : "s"}`;
}

export function outcomeLine(
  kind: "restore" | "purge",
  done: number,
  failed: number,
): { tone: "success" | "warning" | "danger"; text: string } {
  const items = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
  const verb = kind === "restore" ? "Restored" : "Deleted for good:";
  if (done === 0) {
    return {
      tone: "danger",
      text:
        kind === "restore"
          ? `Nothing was restored. ${failed === 1 ? "The item" : "The items"} below couldn’t come back.`
          : `Nothing was deleted. ${failed === 1 ? "The item" : "The items"} below couldn’t go.`,
    };
  }
  const text = `${verb} ${items(done)}.`;
  if (failed === 0) return { tone: "success", text };
  return { tone: "warning", text: `${text} ${items(failed)} couldn’t be done (see below).` };
}

export function creditsLine(
  credits: { allowance: number; left: number } | null,
  format: (n: number) => string,
): string {
  if (!credits) return "No SMS bundle yet";
  return `${format(credits.left)} of ${format(credits.allowance)} left`;
}

export function creditsUsedPercent(credits: { allowance: number; used: number } | null): number {
  if (!credits || credits.allowance <= 0) return 0;
  return Math.min(100, Math.round((100 * credits.used) / credits.allowance));
}

export type OnlineState = "unavailable" | "module_off" | "not_set_up" | "off" | "on";

export function onlineState(payments: {
  available: boolean;
  fees_module: boolean;
  enabled: boolean;
  settlement: unknown;
}): OnlineState {
  if (!payments.available) return "unavailable";
  if (!payments.fees_module) return "module_off";
  if (payments.enabled) return "on";
  return payments.settlement ? "off" : "not_set_up";
}

export interface SettlementValues {
  kind: "mobile_money" | "ghipss";
  bank_code: string;
  account_number: string;
  business_name: string;
  password: string;
}

export function settlementProblems(
  values: SettlementValues,
): Partial<Record<keyof SettlementValues, string>> {
  const problems: Partial<Record<keyof SettlementValues, string>> = {};
  const momo = values.kind === "mobile_money";
  if (!values.bank_code) problems.bank_code = momo ? "Choose the network." : "Choose the bank.";
  let digits = values.account_number.replace(/\D/g, "");
  if (momo && digits.length === 12 && digits.startsWith("233")) digits = `0${digits.slice(3)}`;
  if (momo && (digits.length !== 10 || !digits.startsWith("0"))) {
    problems.account_number = "Enter the 10-digit Mobile Money number.";
  } else if (!momo && (digits.length < 9 || digits.length > 20)) {
    problems.account_number = "Enter the account number (digits only).";
  }
  if (!values.password) problems.password = "Enter your password.";
  return problems;
}
