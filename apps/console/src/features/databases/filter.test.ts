import { describe, expect, it } from "vitest";

import type { DatabaseRow } from "./api";
import { filterDatabases, sortForAttention } from "./filter";

function row(
  database: string,
  school: string,
  status: DatabaseRow["status"],
  server = "primary",
): DatabaseRow {
  return {
    database,
    school,
    school_id: database,
    server,
    size_bytes: 1024,
    schema_version: "v2026.11.2",
    up_to_date: true,
    status,
    status_label: status,
    migrated_at: null,
    last_backup_at: null,
  };
}

const rows = [
  row("tenant_northbridge", "Northbridge Academy", "healthy"),
  row("tenant_hilltop", "Cape Coast Hilltop", "migration_failed", "db-accra-02"),
  row("tenant_seaview", "Takoradi Seaview", "archived", "archive"),
  row("tenant_brightstars", "Bright Stars Montessori", "migrating", "db-accra-02"),
];

describe("filterDatabases", () => {
  it("searches database and school names", () => {
    expect(
      filterDatabases(rows, { q: "HILL", server: "", status: "" }).map((r) => r.database),
    ).toEqual(["tenant_hilltop"]);
    expect(filterDatabases(rows, { q: "montessori", server: "", status: "" })).toHaveLength(1);
  });

  it("filters by cluster and status", () => {
    expect(filterDatabases(rows, { q: "", server: "db-accra-02", status: "" })).toHaveLength(2);
    expect(filterDatabases(rows, { q: "", server: "", status: "archived" })).toHaveLength(1);
  });
});

describe("sortForAttention", () => {
  it("puts failed migrations first, then running ones, then the rest by name", () => {
    expect(sortForAttention(rows).map((r) => r.database)).toEqual([
      "tenant_hilltop",
      "tenant_brightstars",
      "tenant_northbridge",
      "tenant_seaview",
    ]);
  });
});
