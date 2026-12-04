import { describe, expect, it } from "vitest";

import { overviewSchema, schoolBreakdown } from "./api";

describe("schoolBreakdown", () => {
  it("reads like the card on 02/02", () => {
    expect(schoolBreakdown({ total: 42, active: 38, trial: 3, read_only: 1, suspended: 0 })).toBe(
      "38 active · 3 trial · 1 read-only",
    );
    expect(schoolBreakdown({ total: 0, active: 0, trial: 0, read_only: 0, suspended: 0 })).toBe(
      "0 active",
    );
  });
});

describe("overviewSchema", () => {
  it("accepts the API's answer for someone without billing access", () => {
    const parsed = overviewSchema.parse({
      today: "2026-11-23",
      onboarding: { new: 3, in_progress: 2, approved: 1 },
      recent_activity: [],
      jobs: { queued: null },
      schools: { total: 1, active: 1, trial: 0, read_only: 0, suspended: 0 },
      billing: null,
      infrastructure: {
        school_databases: 1,
        migration_failed: 0,
        backups: "Render point-in-time recovery",
      },
    });
    expect(parsed.infrastructure.last_backup_at).toBeNull();
  });
});
