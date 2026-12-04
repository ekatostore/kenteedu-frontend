import { describe, expect, it } from "vitest";

import type { Member } from "./api";
import { lastActive, rowActions, validateInvite } from "./members";

function member(overrides: Partial<Member>): Member {
  return {
    id: "m1",
    full_name: "Kwame Nkansah",
    email: "kwame@kenteedu.com",
    role: "developer",
    role_label: "Developer",
    can_do: "Create schools, databases, migrations",
    two_step_enabled: true,
    is_active: true,
    locked: false,
    last_active_at: null,
    ...overrides,
  };
}

describe("lastActive", () => {
  const now = new Date(2026, 10, 25, 14, 0);

  it("reads like 02/10", () => {
    expect(lastActive(null, now)).toBe("Never");
    expect(lastActive(new Date(2026, 10, 25, 13, 59).toISOString(), now)).toBe("Now");
    expect(lastActive(new Date(2026, 10, 25, 13, 48).toISOString(), now)).toBe("12 min");
    expect(lastActive(new Date(2026, 10, 25, 12, 50).toISOString(), now)).toBe("1 hr");
    expect(lastActive(new Date(2026, 10, 25, 9, 0).toISOString(), now)).toBe("5 hrs");
    expect(lastActive(new Date(2026, 10, 24, 23, 30).toISOString(), now)).toBe("Yesterday");
    expect(lastActive(new Date(2026, 10, 20, 9, 0).toISOString(), now)).toBe("20 Nov");
    expect(lastActive(new Date(2025, 10, 20, 9, 0).toISOString(), now)).toBe("20 Nov 2025");
  });
});

describe("rowActions", () => {
  const me = member({ id: "me", role: "super_admin" });

  it("offers nothing on your own row", () => {
    expect(rowActions(me, "me", [me])).toEqual([]);
  });

  it("keeps the last active Super Admin's role and access", () => {
    const other = member({ id: "sa2", role: "super_admin" });
    expect(rowActions(other, "dev", [other, member({ id: "dev" })])).toEqual(["reset-two-step"]);
    expect(rowActions(other, "me", [me, other])).toContain("deactivate");
  });

  it("offers unlock only when locked, and only reactivate when deactivated", () => {
    expect(rowActions(member({ locked: true }), "me", [me])).toEqual([
      "change-role",
      "reset-two-step",
      "unlock",
      "deactivate",
    ]);
    expect(rowActions(member({ is_active: false }), "me", [me])).toEqual(["reactivate"]);
  });
});

describe("validateInvite", () => {
  const team = [member({})];

  it("asks for each field", () => {
    expect(validateInvite({ full_name: "", email: "", role: "" }, team)).toEqual({
      full_name: "Enter their full name.",
      email: "Enter their work email.",
      role: "Choose a role.",
    });
  });

  it("refuses a bad address or someone already on the team", () => {
    expect(
      validateInvite({ full_name: "Ama", email: "ama@", role: "support" }, team).email,
    ).toMatch(/like name@/);
    expect(
      validateInvite({ full_name: "Kwame", email: " KWAME@kenteedu.com ", role: "billing" }, team)
        .email,
    ).toBe("This person is already on the team.");
    expect(
      validateInvite({ full_name: "Ama Owusu", email: "ama@kenteedu.com", role: "support" }, team),
    ).toEqual({});
  });
});
