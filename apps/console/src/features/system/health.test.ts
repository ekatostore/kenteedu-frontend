import { describe, expect, it } from "vitest";

import type { HealthCheck } from "./api";
import { areaStatus, sorted, verdict } from "./health";

const check = (key: string, status: HealthCheck["status"]): HealthCheck => ({
  key,
  area: "core",
  label: key,
  status,
  detail: "",
  fix: "",
});

describe("system health", () => {
  it("puts problems first and sums up", () => {
    const checks = [check("a", "ok"), check("b", "warn"), check("c", "fail"), check("d", "ok")];
    expect(sorted(checks).map((c) => c.key)).toEqual(["c", "b", "a", "d"]);
    expect(areaStatus(checks)).toBe("fail");
    expect(areaStatus([check("a", "ok")])).toBe("ok");
    expect(verdict({ ok: 3, warn: 0, fail: 1 }).title).toBe("1 thing to fix before schools use it");
    expect(verdict({ ok: 3, warn: 2, fail: 0 }).tone).toBe("warning");
    expect(verdict({ ok: 3, warn: 0, fail: 0 }).title).toBe("Everything checks out");
  });
});
