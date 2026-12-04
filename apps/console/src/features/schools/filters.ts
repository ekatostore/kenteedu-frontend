import type { SchoolFilters } from "./api";
import { REGIONS, STATUS_FILTERS } from "./statuses";

const STATUSES = new Set(STATUS_FILTERS.map((option) => option.value));
const PLANS = new Set(["", "term", "yearly"]);

/** 02/03's filters live in the address (the top bar's search lands here as ?q=). */
export function schoolFiltersFrom(params: URLSearchParams): SchoolFilters {
  const page = Number(params.get("page"));
  const status = params.get("status") ?? "";
  const plan = params.get("plan") ?? "";
  const region = params.get("region") ?? "";
  return {
    q: params.get("q") ?? "",
    status: STATUSES.has(status) ? status : "",
    plan: PLANS.has(plan) ? plan : "",
    region: (REGIONS as readonly string[]).includes(region) ? region : "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function schoolSearch(filters: SchoolFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.plan) params.set("plan", filters.plan);
  if (filters.status) params.set("status", filters.status);
  if (filters.region) params.set("region", filters.region);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}
