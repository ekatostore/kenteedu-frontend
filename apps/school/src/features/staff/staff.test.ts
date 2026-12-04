import { describe, expect, it } from "vitest";

import {
  addStaffInput,
  classesForSubject,
  emptyStaff,
  rowStatus,
  staffFiltersFrom,
  staffQuery,
  staffSearch,
  updateStaffInput,
  validateStaff,
} from "./staff-form";

const comfort = {
  ...emptyStaff("2026-11-30"),
  first_name: "Comfort",
  last_name: "Addo",
  phone: "0208153341",
  email: "C.Addo@northbridge.edu.gh",
};

describe("staff list", () => {
  it("keeps the tab and filters in the address", () => {
    const filters = staffFiltersFrom(new URLSearchParams("tab=former&q=kojo&page=2"));
    expect(filters).toEqual({ tab: "former", q: "kojo", department: "", role: "", page: 2 });
    expect(staffSearch(filters)).toBe("?tab=former&q=kojo&page=2");
    expect(staffFiltersFrom(new URLSearchParams("tab=nope")).tab).toBe("all");
    expect(staffQuery({ ...filters, q: "" })).toEqual({
      tab: "former",
      q: undefined,
      department: undefined,
      role: undefined,
    });
  });

  it("reads someone invited but not signed in as Invited", () => {
    expect(
      rowStatus({ status: "active", status_label: "Active", account: { status: "invited" } }).label,
    ).toBe("Invited");
    expect(rowStatus({ status: "on_leave", status_label: "On leave", account: null }).tone).toBe(
      "warning",
    );
    expect(rowStatus({ status: "active", status_label: "Active", account: null }).label).toBe(
      "Active",
    );
  });
});

describe("add staff", () => {
  it("checks names, phone, email and ID numbers", () => {
    expect(validateStaff(comfort, { invite: true })).toEqual({});
    const errors = validateStaff(
      {
        ...comfort,
        first_name: "",
        phone: "123",
        ghana_card_number: "GHA-12",
        ssnit_number: "1234",
      },
      { invite: false },
    );
    expect(Object.keys(errors).sort()).toEqual([
      "first_name",
      "ghana_card_number",
      "phone",
      "ssnit_number",
    ]);
    expect(
      validateStaff({ ...comfort, ghana_card_number: "GHA-•••••••-3" }, { invite: false }),
    ).toEqual({});
  });

  it("only invites when a role is chosen", () => {
    const none = addStaffInput(
      comfort,
      { role: "", send_email: true, send_sms: true, require_two_step: false },
      "c1",
      [],
    );
    expect("role" in none).toBe(false);
    expect("class_teacher_of" in none).toBe(false);
    expect(none.email).toBe("c.addo@northbridge.edu.gh");
    const teacher = addStaffInput(
      comfort,
      { role: "teacher", send_email: true, send_sms: false, require_two_step: false },
      "c1",
      [
        { subject: "s1", classes: ["c1", "c2"] },
        { subject: "", classes: [] },
      ],
    );
    expect(teacher).toMatchObject({
      role: "teacher",
      send_sms: false,
      class_teacher_of: ["c1"],
      teaching: [{ subject: "s1", classes: ["c1", "c2"] }],
    });
  });

  it("sends only changes when editing, never masked numbers", () => {
    const base = { ...comfort, ghana_card_number: "GHA-•••••••-3" };
    expect(updateStaffInput(base, base, null, "", [])).toEqual({});
    expect(
      updateStaffInput(
        { ...base, position: "HOD", ghana_card_number: "GHA-••••-4" },
        base,
        "c2",
        "c1",
        [],
      ),
    ).toEqual({
      position: "HOD",
      class_teacher_of: ["c2"],
    });
  });

  it("offers the classes at a subject's levels", () => {
    const classes = [
      { id: "a", level: "JHS 1" },
      { id: "b", level: "Primary 4" },
    ];
    expect(classesForSubject(classes, [{ name: "JHS 1" }]).map((item) => item.id)).toEqual(["a"]);
    expect(classesForSubject(classes, []).length).toBe(2);
  });
});
