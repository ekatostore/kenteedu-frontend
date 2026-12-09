import type { RequestFilters } from "./api";
import { isStageFilter } from "./stages";

export function filtersFrom(params: URLSearchParams): RequestFilters {
  const stage = params.get("stage");
  const page = Number(params.get("page"));
  return {
    stage: isStageFilter(stage) ? stage : "all",
    owner: params.get("owner") ?? "",
    q: params.get("q") ?? "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function searchFor(filters: RequestFilters): string {
  const params = new URLSearchParams();
  if (filters.stage !== "all") params.set("stage", filters.stage);
  if (filters.owner) params.set("owner", filters.owner);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function daysText(days: number): string {
  const rounded = Math.round(days * 10) / 10;
  return `${rounded.toLocaleString("en-GH")} ${rounded === 1 ? "day" : "days"}`;
}
