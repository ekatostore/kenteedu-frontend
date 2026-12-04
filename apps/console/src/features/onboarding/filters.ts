import type { RequestFilters } from "./api";
import { isStageFilter } from "./stages";

/** The list's filters live in the address, so Back, refresh and shared links keep them. */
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

/** "?stage=new&owner=me" (defaults left out; "" when everything is the default). */
export function searchFor(filters: RequestFilters): string {
  const params = new URLSearchParams();
  if (filters.stage !== "all") params.set("stage", filters.stage);
  if (filters.owner) params.set("owner", filters.owner);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** "3 days", "1 day", "2.5 days" for "Average time to go live". */
export function daysText(days: number): string {
  const rounded = Math.round(days * 10) / 10;
  return `${rounded.toLocaleString("en-GH")} ${rounded === 1 ? "day" : "days"}`;
}
