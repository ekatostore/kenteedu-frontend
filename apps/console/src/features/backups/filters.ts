/** Which list the backups page shows, and its filters, all kept in the address. */
export type BackupsView = "backups" | "restores";

export interface BackupFilters {
  /** "" every database, "platform", or a school's id. */
  school: string;
  kind: string;
  status: string;
  page: number;
}

export interface RestoreFilters {
  school: string;
  kind: string;
  page: number;
}

function page(value: string | null): number {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 1;
}

export function backupsPageFrom(params: URLSearchParams): {
  view: BackupsView;
  backups: BackupFilters;
  restores: RestoreFilters;
} {
  const view: BackupsView = params.get("view") === "restores" ? "restores" : "backups";
  const school = params.get("school") ?? "";
  return {
    view,
    backups: {
      school,
      kind: view === "backups" ? (params.get("kind") ?? "") : "",
      status: view === "backups" ? (params.get("status") ?? "") : "",
      page: view === "backups" ? page(params.get("page")) : 1,
    },
    restores: {
      school,
      kind: view === "restores" ? (params.get("kind") ?? "") : "",
      page: view === "restores" ? page(params.get("page")) : 1,
    },
  };
}

/** The address for a view and its filters; the school filter carries across both views. */
export function backupsSearch(
  view: BackupsView,
  filters: { school: string; kind: string; status?: string; page: number },
): string {
  const params = new URLSearchParams();
  if (view === "restores") params.set("view", "restores");
  if (filters.school) params.set("school", filters.school);
  if (filters.kind) params.set("kind", filters.kind);
  if (filters.status) params.set("status", filters.status);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

type Tone = "success" | "warning" | "info" | "danger" | "neutral";

export function backupTone(status: string): Tone {
  switch (status) {
    case "succeeded":
      return "success";
    case "running":
      return "info";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

export function restoreTone(status: string): Tone {
  switch (status) {
    case "succeeded":
      return "success";
    case "running":
      return "info";
    case "failed":
      return "danger";
    case "undone":
      return "warning";
    default:
      return "neutral";
  }
}

/** The API compares the typed subdomain trimmed and lower-cased, so the button does too. */
export function confirmMatches(typed: string, slug: string): boolean {
  return typed.trim().toLowerCase() === slug.toLowerCase();
}

/** A school's backup that finished and is still in storage can be restored from. */
export function canRestoreFrom(backup: { status: string; school: unknown }): boolean {
  return backup.status === "succeeded" && backup.school !== null;
}

/** The restore's log, one line per step, without blank lines. */
export function logLines(log: string): string[] {
  return log
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== "");
}

/** Whole days left to undo a restore (0 on the last day, null once it can't be undone). */
export function undoDaysLeft(undoUntil: string | null, now: Date = new Date()): number | null {
  if (!undoUntil) return null;
  const left = new Date(undoUntil).getTime() - now.getTime();
  if (left <= 0) return null;
  return Math.floor(left / 86_400_000);
}
