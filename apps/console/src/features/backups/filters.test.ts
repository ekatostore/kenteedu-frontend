import { describe, expect, it } from "vitest";

import {
  backupsPageFrom,
  backupsSearch,
  canRestoreFrom,
  confirmMatches,
  logLines,
  restoreTone,
  undoDaysLeft,
} from "./filters";

describe("backups page address", () => {
  it("reads the view and its own filters, keeping the school across views", () => {
    const backups = backupsPageFrom(new URLSearchParams("school=platform&kind=manual&page=2"));
    expect(backups.view).toBe("backups");
    expect(backups.backups).toEqual({ school: "platform", kind: "manual", status: "", page: 2 });
    expect(backups.restores).toEqual({ school: "platform", kind: "", page: 1 });

    const restores = backupsPageFrom(new URLSearchParams("view=restores&kind=drill&page=x"));
    expect(restores.view).toBe("restores");
    expect(restores.restores).toEqual({ school: "", kind: "drill", page: 1 });
    expect(restores.backups.kind).toBe("");
  });

  it("writes only what's set", () => {
    expect(backupsSearch("backups", { school: "", kind: "", status: "", page: 1 })).toBe("");
    expect(backupsSearch("restores", { school: "abc", kind: "restore", page: 3 })).toBe(
      "?view=restores&school=abc&kind=restore&page=3",
    );
  });
});

describe("restoring", () => {
  it("matches the typed subdomain the way the API does", () => {
    expect(confirmMatches("  Kasoaheights ", "kasoaheights")).toBe(true);
    expect(confirmMatches("kasoa", "kasoaheights")).toBe(false);
  });

  it("restores only a school's finished backups", () => {
    const school = { id: "s", name: "Kasoa", slug: "kasoa" };
    expect(canRestoreFrom({ status: "succeeded", school })).toBe(true);
    expect(canRestoreFrom({ status: "succeeded", school: null })).toBe(false);
    expect(canRestoreFrom({ status: "deleted", school })).toBe(false);
  });

  it("splits the log into lines", () => {
    expect(logLines("Safety backup… done\r\n\nLoading 42 tables  \n")).toEqual([
      "Safety backup… done",
      "Loading 42 tables",
    ]);
  });

  it("counts the days left to undo", () => {
    const now = new Date("2026-11-29T12:00:00Z");
    expect(undoDaysLeft("2026-12-06T12:00:00Z", now)).toBe(7);
    expect(undoDaysLeft("2026-11-29T18:00:00Z", now)).toBe(0);
    expect(undoDaysLeft("2026-11-28T12:00:00Z", now)).toBeNull();
    expect(undoDaysLeft(null, now)).toBeNull();
    expect(restoreTone("undone")).toBe("warning");
  });
});
