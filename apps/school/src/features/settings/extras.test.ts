import { describe, expect, it } from "vitest";

import {
  actionTone,
  auditFiltersFrom,
  auditQuery,
  auditSearch,
  binFiltersFrom,
  binQuery,
  binSearch,
  creditsLine,
  creditsUsedPercent,
  datesProblem,
  keptLine,
  linkedLine,
  onlineState,
  outcomeLine,
  removedIn,
  removedTone,
  settlementProblems,
} from "./extras";
import { firstTab, visibleTabs } from "./tabs";

describe("settings tabs", () => {
  it("adds Audit log for its own permission, and Recycle bin and Integrations for settings", () => {
    const auditOnly = (module: string) => module === "audit_log";
    expect(visibleTabs(auditOnly).map((tab) => tab.key)).toEqual(["audit-log"]);
    expect(firstTab(auditOnly)).toBe("/settings/audit-log");
    const settingsOnly = (module: string) => module === "settings";
    expect(visibleTabs(settingsOnly).map((tab) => tab.key)).toEqual([
      "general",
      "subscription",
      "modules",
      "recycle-bin",
      "integrations",
      "support-access",
    ]);
    // Chat (C1) only while the Messaging module is on.
    expect(visibleTabs(settingsOnly, ["messaging"]).map((tab) => tab.key)).toContain("chat");
  });
});

describe("audit log filters", () => {
  it("reads the address, ignoring dates it can't use", () => {
    const filters = auditFiltersFrom(
      new URLSearchParams("q=efua&who=system&category=fees&since=2026-11-01&until=soon&page=3"),
    );
    expect(filters).toEqual({
      q: "efua",
      who: "system",
      category: "fees",
      since: "2026-11-01",
      until: "",
      page: 3,
    });
    expect(auditFiltersFrom(new URLSearchParams("page=-2")).page).toBe(1);
  });

  it("writes the address and the API query", () => {
    const filters = {
      q: " efua ",
      who: "",
      category: "fees",
      since: "2026-11-01",
      until: "",
      page: 2,
    };
    expect(auditSearch(filters)).toBe("?q=efua&category=fees&since=2026-11-01&page=2");
    expect(auditSearch({ ...filters, q: "", category: "", since: "", page: 1 })).toBe("");
    expect(auditQuery(filters)).toEqual({
      q: "efua",
      who: undefined,
      category: "fees",
      since: "2026-11-01",
      until: undefined,
      page: 2,
    });
    expect(auditQuery(filters, { withPage: false }).page).toBe(undefined);
  });

  it("points out a start date after the end date", () => {
    expect(datesProblem({ since: "2026-11-20", until: "2026-11-01" })).toBe(
      "The start date is after the end date.",
    );
    expect(datesProblem({ since: "2026-11-01", until: "2026-11-01" })).toBe(null);
    expect(datesProblem({ since: "", until: "2026-11-01" })).toBe(null);
  });

  it("colours actions by what they did", () => {
    expect(actionTone("fees.discount_deleted", "fees")).toBe("danger");
    expect(actionTone("exams.report_cards_unpublished", "exams")).toBe("danger");
    expect(actionTone("access.sign_in_failed", "sign_in")).toBe("danger");
    expect(actionTone("access.signed_in", "sign_in")).toBe("neutral");
    expect(actionTone("timetable.published", "timetable")).toBe("accent");
    expect(actionTone("people.student_enrolled", "students")).toBe("success");
    expect(actionTone("recycle_bin.restored", "settings")).toBe("success");
    expect(actionTone("communication.announcement_sent", "communication")).toBe("info");
    expect(actionTone("school.profile_updated", "settings")).toBe("warning");
    expect(actionTone("people.student_updated", "students")).toBe("neutral");
    expect(keptLine(7)).toBe("Kept for 7 years");
    expect(keptLine(1)).toBe("Kept for 1 year");
  });
});

describe("recycle bin", () => {
  it("keeps its filters in the address", () => {
    const filters = binFiltersFrom(new URLSearchParams("q=jhs&type=class&page=2"));
    expect(filters).toEqual({ q: "jhs", type: "class", page: 2 });
    expect(binSearch(filters)).toBe("?q=jhs&type=class&page=2");
    expect(binSearch({ q: "", type: "", page: 1 })).toBe("");
    expect(binQuery({ q: " ", type: "", page: 1 })).toEqual({
      q: undefined,
      type: undefined,
      page: undefined,
    });
  });

  it("says when items go, and what comes back with them", () => {
    expect(removedIn(29)).toBe("29 days");
    expect(removedIn(1)).toBe("1 day");
    expect(removedIn(0)).toBe("Today");
    expect(removedTone(3)).toBe("danger");
    expect(removedTone(10)).toBe("warning");
    expect(removedTone(25)).toBe("neutral");
    expect(linkedLine(0)).toBe("");
    expect(linkedLine(1)).toBe("With 1 linked record");
    expect(linkedLine(3)).toBe("With 3 linked records");
  });

  it("sums up a restore or a permanent delete", () => {
    expect(outcomeLine("restore", 2, 0)).toEqual({ tone: "success", text: "Restored 2 items." });
    expect(outcomeLine("purge", 1, 1)).toEqual({
      tone: "warning",
      text: "Deleted for good: 1 item. 1 item couldn’t be done (see below).",
    });
    expect(outcomeLine("restore", 0, 1).tone).toBe("danger");
    expect(outcomeLine("purge", 0, 2).text).toBe(
      "Nothing was deleted. The items below couldn’t go.",
    );
  });
});

describe("integrations", () => {
  it("describes this period's SMS credits", () => {
    const format = (n: number) => n.toLocaleString("en-GB");
    expect(creditsLine({ allowance: 10000, left: 8212 }, format)).toBe("8,212 of 10,000 left");
    expect(creditsLine(null, format)).toBe("No SMS bundle yet");
    expect(creditsUsedPercent({ allowance: 10000, used: 1788 })).toBe(18);
    expect(creditsUsedPercent({ allowance: 100, used: 150 })).toBe(100);
    expect(creditsUsedPercent({ allowance: 0, used: 5 })).toBe(0);
    expect(creditsUsedPercent(null)).toBe(0);
  });
});

describe("online payments card", () => {
  it("knows where the school stands", () => {
    const base = { available: true, fees_module: true, enabled: false, settlement: null };
    expect(onlineState({ ...base, available: false })).toBe("unavailable");
    expect(onlineState({ ...base, fees_module: false })).toBe("module_off");
    expect(onlineState(base)).toBe("not_set_up");
    expect(onlineState({ ...base, settlement: {} })).toBe("off");
    expect(onlineState({ ...base, enabled: true, settlement: {} })).toBe("on");
  });

  it("checks the settlement account before sending", () => {
    const momo = {
      kind: "mobile_money" as const,
      bank_code: "MTN",
      account_number: "024 123 4567",
      business_name: "Northbridge Academy",
      password: "x",
    };
    expect(settlementProblems(momo)).toEqual({});
    expect(settlementProblems({ ...momo, account_number: "+233 24 123 4567" })).toEqual({});
    expect(
      settlementProblems({ ...momo, account_number: "02412", bank_code: "", password: "" }),
    ).toEqual({
      bank_code: "Choose the network.",
      account_number: "Enter the 10-digit Mobile Money number.",
      password: "Enter your password.",
    });
    expect(
      settlementProblems({ ...momo, kind: "ghipss", account_number: "1441000123456" }),
    ).toEqual({});
    expect(
      settlementProblems({ ...momo, kind: "ghipss", account_number: "12" }).account_number,
    ).toBe("Enter the account number (digits only).");
  });
});
