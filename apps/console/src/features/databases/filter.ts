import type { DatabaseRow } from "./api";

export interface DatabaseFilters {
  q: string;
  server: string;
  status: string;
}

/** The list comes whole from the API, so 02/09's search and filters work in the browser. */
export function filterDatabases(
  rows: readonly DatabaseRow[],
  filters: DatabaseFilters,
): DatabaseRow[] {
  const q = filters.q.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!q || row.database.toLowerCase().includes(q) || row.school.toLowerCase().includes(q)) &&
      (!filters.server || row.server === filters.server) &&
      (!filters.status || row.status === filters.status),
  );
}

/** Failed migrations first, then the rest by name: what needs attention is at the top. */
export function sortForAttention(rows: readonly DatabaseRow[]): DatabaseRow[] {
  const weight = (row: DatabaseRow) =>
    row.status === "migration_failed"
      ? 0
      : row.status === "migrating" || row.status === "restoring"
        ? 1
        : 2;
  return [...rows].sort((a, b) => weight(a) - weight(b) || a.database.localeCompare(b.database));
}
