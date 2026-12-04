import type { SchoolUser, UserAction } from "./api";

/** Settings → Users' filters, kept in the address (?q=…&role=…&status=…&two_step=…&page=2). */
export interface UserFilters {
  q: string;
  role: string;
  status: "" | "invited" | "active" | "suspended";
  two_step: "" | "on" | "off";
  page: number;
}

export const STATUSES = [
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "suspended", label: "Suspended" },
] as const;

export const TWO_STEP = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
] as const;

function oneOf<T extends string>(value: string | null, options: readonly { value: T }[]): T | "" {
  return options.find((option) => option.value === value)?.value ?? "";
}

export function userFiltersFrom(params: URLSearchParams): UserFilters {
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "",
    role: params.get("role") ?? "",
    status: oneOf(params.get("status"), STATUSES),
    two_step: oneOf(params.get("two_step"), TWO_STEP),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function userSearch(filters: UserFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.role) params.set("role", filters.role);
  if (filters.status) params.set("status", filters.status);
  if (filters.two_step) params.set("two_step", filters.two_step);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function userQuery(filters: UserFilters) {
  return {
    q: filters.q.trim() || undefined,
    role: filters.role || undefined,
    status: filters.status || undefined,
    two_step: filters.two_step || undefined,
    page: filters.page > 1 ? filters.page : undefined,
  };
}

export type RowAction = "change-role" | UserAction;

const ADMIN_ROLES = new Set(["super_admin", "school_admin"]);

/**
 * The "•••" menu for one person, following the API's guard rails (backend
 * apps/access/services/users.py): nothing changes your own role or suspends you; only a
 * Super Admin acts on a Super Admin. The API checks again (and "last active admin").
 */
export function rowActions(
  user: Pick<SchoolUser, "id" | "status" | "role">,
  me: { id: string; role: string },
  can: { edit: boolean; create: boolean },
): RowAction[] {
  if (user.id === me.id) return [];
  if (user.role.key === "super_admin" && me.role !== "super_admin") return [];
  const actions: RowAction[] = [];
  if (can.edit && user.status !== "suspended") actions.push("change-role");
  if (user.status === "invited" && can.create) actions.push("resend-invitation");
  if (can.edit && user.status === "active") actions.push("reset-password", "reset-two-step");
  if (can.edit && user.status === "suspended") actions.push("reactivate");
  if (can.edit && user.status !== "suspended") actions.push("suspend");
  return actions;
}

/** Roles someone may give: only a Super Admin makes Super Admins. */
export function assignableRoles<T extends { key: string; is_system?: boolean }>(
  roles: T[],
  myRole: string,
): T[] {
  return roles.filter((role) => role.key !== "super_admin" || myRole === "super_admin");
}

export function isAdminRole(key: string): boolean {
  return ADMIN_ROLES.has(key);
}

/** "Now", "10 min ago", "1 hr ago", "Today", "Yesterday", "3 weeks ago", or "—". */
export function lastActive(value: string | null, now: Date): string {
  if (!value) return "—";
  const then = new Date(value);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 2) return "Now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 6) return `${hours} hr ago`;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (then >= startOfToday) return "Today";
  const days = Math.ceil((startOfToday.getTime() - then.getTime()) / 86_400_000);
  if (days <= 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  const months = Math.floor(days / 30);
  return months <= 1 ? "1 month ago" : `${months} months ago`;
}
