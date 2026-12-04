/** System health: words and order. Pure. */

import type { HealthCheck, HealthReport } from "./api";

const ORDER = { fail: 0, warn: 1, ok: 2 } as const;

/** Problems first within an area, then the rest as the API sent them. */
export function sorted(checks: readonly HealthCheck[]): HealthCheck[] {
  return checks
    .map((check, index) => ({ check, index }))
    .sort((a, b) => ORDER[a.check.status] - ORDER[b.check.status] || a.index - b.index)
    .map(({ check }) => check);
}

export function verdict(totals: HealthReport["totals"]): {
  tone: "success" | "warning" | "danger";
  title: string;
} {
  if (totals.fail > 0) {
    return {
      tone: "danger",
      title: `${totals.fail} ${totals.fail === 1 ? "thing" : "things"} to fix before schools use it`,
    };
  }
  if (totals.warn > 0) {
    return {
      tone: "warning",
      title: `Ready, with ${totals.warn} ${totals.warn === 1 ? "thing" : "things"} to look at`,
    };
  }
  return { tone: "success", title: "Everything checks out" };
}

export function areaStatus(checks: readonly HealthCheck[]): "ok" | "warn" | "fail" {
  if (checks.some((c) => c.status === "fail")) return "fail";
  if (checks.some((c) => c.status === "warn")) return "warn";
  return "ok";
}
