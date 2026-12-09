export interface StudentFilters {
  q: string;
  class: string;
  status: string;
  gender: "" | "male" | "female";
  page: number;
}

export const STATUS_FILTERS = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "left", label: "Transferred or withdrawn" },
  { value: "graduated", label: "Graduated" },
  { value: "all", label: "Everyone" },
] as const;

export function studentFiltersFrom(params: URLSearchParams): StudentFilters {
  const page = Number(params.get("page"));
  const status = params.get("status") ?? "";
  const gender = params.get("gender");
  return {
    q: params.get("q") ?? "",
    class: params.get("class") ?? "",
    status: STATUS_FILTERS.some((item) => item.value === status) ? status : "active",
    gender: gender === "male" || gender === "female" ? gender : "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function studentSearch(filters: StudentFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.class) params.set("class", filters.class);
  if (filters.status !== "active") params.set("status", filters.status);
  if (filters.gender) params.set("gender", filters.gender);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function studentQuery(filters: StudentFilters) {
  return {
    q: filters.q.trim() || undefined,
    class: filters.class || undefined,
    status: filters.status,
    gender: filters.gender || undefined,
  };
}

export const STATUS_TONE: Record<string, "success" | "warning" | "neutral" | "info"> = {
  active: "success",
  pending: "warning",
  transferred: "neutral",
  withdrawn: "neutral",
  graduated: "info",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_MESSAGE_STUDENTS = 200;

export function messageSearch(ids: string[]): string {
  const clean = [...new Set(ids)].filter((id) => UUID.test(id)).slice(0, MAX_MESSAGE_STUDENTS);
  return clean.length > 0 ? `?students=${clean.join(",")}` : "";
}

export function studentsFromSearch(params: URLSearchParams): string[] {
  const raw = params.get("students") ?? "";
  return [...new Set(raw.split(","))].filter((id) => UUID.test(id)).slice(0, MAX_MESSAGE_STUDENTS);
}

export function attendanceText(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return "—";
  return `${Number.isInteger(rate) ? rate : rate.toFixed(1)}%`;
}
