import { describe, expect, it } from "vitest";

import { generalChanges, generalValues, validateGeneral, type GeneralSource } from "./general-form";
import { parseList } from "./paste-list";
import { matrixRows, permissionSummary, samePermissions, setRow, toggle } from "./roles";
import { firstTab, visibleTabs } from "./tabs";
import { lastActive, rowActions, userFiltersFrom, userQuery, userSearch } from "./users";

const profile: GeneralSource = {
  name: "Northbridge Academy",
  short_name: "NBA",
  school_type: "basic-jhs",
  ownership: "private",
  motto: "Knowledge · Character",
  year_founded: 1998,
  email: "info@northbridge.edu.gh",
  phone: "+233302224580",
  phone_display: "030 222 4580",
  website: "",
  region: "Greater Accra",
  city: "East Legon",
  digital_address: "GA-492-7781",
  street_address: "",
  primary_colour: "#123B2A",
  accent_colour: "#E3A72F",
  report_footer: "Knowledge · Character",
  time_zone: "Africa/Accra",
  date_format: "d_mmm_yyyy",
  sms_sender_name: "NBRIDGE",
};

describe("settings tabs", () => {
  it("shows only the tabs a role may open, and /settings opens the first", () => {
    const usersOnly = (module: string) => module === "users";
    expect(visibleTabs(usersOnly).map((tab) => tab.key)).toEqual(["users"]);
    expect(firstTab(usersOnly)).toBe("/settings/users");
    expect(firstTab(() => true)).toBe("/settings/general");
    expect(firstTab(() => false)).toBe(null);
  });
});

describe("general settings", () => {
  it("sends only what changed", () => {
    const base = generalValues(profile);
    expect(generalChanges(base, base)).toEqual({});
    const changed = { ...base, short_name: "nbx", accent_colour: "#e3a72f", motto: "Excel" };
    expect(generalChanges(changed, base)).toEqual({ short_name: "NBX", motto: "Excel" });
  });

  it("checks colours, the SMS sender name and the required fields", () => {
    const base = generalValues(profile);
    expect(validateGeneral(base, 2026)).toEqual({});
    const errors = validateGeneral(
      { ...base, name: "", primary_colour: "green", sms_sender_name: "NORTHBRIDGE ACADEMY" },
      2026,
    );
    expect(Object.keys(errors).sort()).toEqual(["name", "primary_colour", "sms_sender_name"]);
  });
});

describe("users", () => {
  it("keeps the filters in the address", () => {
    const filters = userFiltersFrom(new URLSearchParams("q=ama&status=invited&page=2&two_step=x"));
    expect(filters).toEqual({ q: "ama", role: "", status: "invited", two_step: "", page: 2 });
    expect(userSearch(filters)).toBe("?q=ama&status=invited&page=2");
    expect(userQuery({ ...filters, page: 1 })).toEqual({
      q: "ama",
      role: undefined,
      status: "invited",
      two_step: undefined,
      page: undefined,
    });
  });

  it("follows the API's guard rails in the row menu", () => {
    const me = { id: "me", role: "school_admin" };
    const all = { edit: true, create: true };
    const teacher = {
      id: "t",
      status: "active" as const,
      role: { key: "teacher", name: "Teacher" },
    };
    expect(rowActions({ ...teacher, id: "me" }, me, all)).toEqual([]);
    expect(
      rowActions({ ...teacher, role: { key: "super_admin", name: "Super Admin" } }, me, all),
    ).toEqual([]);
    expect(rowActions(teacher, me, all)).toEqual([
      "change-role",
      "reset-password",
      "reset-two-step",
      "suspend",
    ]);
    expect(rowActions({ ...teacher, status: "invited" }, me, all)).toEqual([
      "change-role",
      "resend-invitation",
      "suspend",
    ]);
    expect(rowActions({ ...teacher, status: "suspended" }, me, all)).toEqual(["reactivate"]);
    expect(rowActions(teacher, me, { edit: false, create: false })).toEqual([]);
  });

  it("says when someone was last active", () => {
    const now = new Date(2026, 10, 29, 14, 0);
    expect(lastActive(null, now)).toBe("—");
    expect(lastActive(new Date(2026, 10, 29, 13, 50).toISOString(), now)).toBe("10 min ago");
    expect(lastActive(new Date(2026, 10, 29, 12, 30).toISOString(), now)).toBe("1 hr ago");
    expect(lastActive(new Date(2026, 10, 29, 6, 0).toISOString(), now)).toBe("Today");
    expect(lastActive(new Date(2026, 10, 28, 18, 0).toISOString(), now)).toBe("Yesterday");
    expect(lastActive(new Date(2026, 10, 8, 9, 0).toISOString(), now)).toBe("3 weeks ago");
  });
});

describe("paste a list", () => {
  it("reads names, contacts and roles, and reports bad lines", () => {
    const result = parseList(
      [
        "Comfort Addo, c.addo@northbridge.edu.gh, Teacher",
        "",
        "024 551 2093\tAbena Darko\taccountant",
        "Kojo",
        "Yaw Mensah, not-a-contact",
      ].join("\n"),
    );
    expect(result.rows).toEqual([
      {
        line: 1,
        full_name: "Comfort Addo",
        identifier: "c.addo@northbridge.edu.gh",
        role: "Teacher",
      },
      { line: 3, full_name: "Abena Darko", identifier: "024 551 2093", role: "accountant" },
    ]);
    expect(result.problems.map((problem) => problem.line)).toEqual([4, 5]);
  });
});

describe("roles matrix", () => {
  it("ticks view with anything else, and clears the row without view", () => {
    let permissions = toggle({}, "students", "export", true);
    expect(permissions).toEqual({ students: ["view", "export"] });
    permissions = toggle(permissions, "students", "edit", true);
    expect(permissions.students).toEqual(["view", "edit", "export"]);
    permissions = toggle(permissions, "students", "export", false);
    expect(permissions.students).toEqual(["view", "edit"]);
    expect(toggle(permissions, "students", "view", false)).toEqual({});
  });

  it("fills or empties a row, compares and sums up", () => {
    const row = { key: "settings", actions: ["view", "edit"] };
    const full = setRow({}, row, true);
    expect(full).toEqual({ settings: ["view", "edit"] });
    expect(setRow(full, row, false)).toEqual({});
    expect(samePermissions({ a: ["edit", "view"] }, { a: ["view", "edit"], b: [] })).toBe(true);
    expect(samePermissions({ a: ["view"] }, { a: ["view", "edit"] })).toBe(false);
    expect(permissionSummary({ a: ["view", "edit"], b: ["view"] })).toBe(
      "3 permissions in 2 modules",
    );
  });

  it("lists modules that are on, and those that are off apart", () => {
    const rows = matrixRows({
      modules: [
        {
          key: "students",
          label: "Students",
          group: "Academics",
          actions: [],
          optional: null,
          enabled: true,
        },
        {
          key: "transport",
          label: "Transport",
          group: "Operations",
          actions: [],
          optional: "transport",
          enabled: false,
        },
      ],
    });
    expect(rows.on.map((module) => module.key)).toEqual(["students"]);
    expect(rows.off.map((module) => module.key)).toEqual(["transport"]);
  });
});
