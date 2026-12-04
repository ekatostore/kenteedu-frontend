import type { ListFilters } from "./api";

/** A billing list's filters from the address (?q=…&plan=…&status=…&page=2&school=…). */
export function listFiltersFrom(params: URLSearchParams): ListFilters {
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "",
    plan: params.get("plan") ?? "",
    status: params.get("status") ?? "",
    school: params.get("school") ?? "",
    method: params.get("method") ?? "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function listSearch(filters: ListFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.plan) params.set("plan", filters.plan);
  if (filters.status) params.set("status", filters.status);
  if (filters.method) params.set("method", filters.method);
  if (filters.school) params.set("school", filters.school);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The first and last day of the month `offset` months from `day` ("2026-12-01", "2026-12-31"). */
export function monthRange(day: string, offset = 0): { from: string; to: string } {
  const [year = 1970, month = 1] = day.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
}
