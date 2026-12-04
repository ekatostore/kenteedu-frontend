import type { DatabaseStatus, SchoolStatus } from "./api";

type Tone = "accent" | "info" | "success" | "danger" | "neutral" | "warning" | "brand";

/** Status badges on 02/03 and 02/06. */
export const SCHOOL_TONES: Record<SchoolStatus, Tone> = {
  draft: "neutral",
  provisioning: "warning",
  failed: "danger",
  trial: "info",
  active: "success",
  read_only: "danger",
  suspended: "neutral",
  archived: "neutral",
};

export const DATABASE_TONES: Record<DatabaseStatus, Tone> = {
  pending: "neutral",
  healthy: "success",
  migrating: "warning",
  migration_failed: "danger",
  archived: "neutral",
  restoring: "warning",
};

/** The Status filter on 02/03, in the order a person thinks of them. */
export const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "trial", label: "Trial" },
  { value: "read_only", label: "Read-only" },
  { value: "suspended", label: "Suspended" },
  { value: "provisioning", label: "Setting up" },
  { value: "failed", label: "Setup failed" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
];

export const REGIONS = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
] as const;

/** A school still being set up has no working database yet: its page is the setup screen. */
export function isSettingUp(status: SchoolStatus): boolean {
  return status === "provisioning" || status === "failed";
}

/** The plan badge from a label: "Yearly plan" → green "Yearly", "Term plan" → gold "Term". */
export function planBadge(label: string | null): { label: string; tone: Tone } | null {
  if (!label) return null;
  const short = label.replace(/ plan$/i, "");
  return { label: short, tone: /year/i.test(label) ? "brand" : "accent" };
}

export const SUSPEND_REASON_LABELS: Record<string, string> = {
  unpaid: "Unpaid subscription",
  school_requested: "The school asked for it",
  terms_breach: "Terms of service breach",
  other: "Other",
};
