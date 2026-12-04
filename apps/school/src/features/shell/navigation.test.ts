import { describe, expect, it } from "vitest";

import { activeHref, navigationFor } from "./navigation";

const labels = (sections: ReturnType<typeof navigationFor>) =>
  sections.flatMap((section) => section.items.map((link) => link.label));

const everything = Object.fromEntries(
  [
    "students",
    "staff",
    "guardians",
    "classes",
    "subjects",
    "timetable",
    "attendance",
    "exams",
    "announcements",
    "academic_setup",
    "settings",
  ].map((module) => [module, ["view"]]),
);

describe("navigationFor", () => {
  it("shows a School Admin the core modules only when nothing optional is on (04/02)", () => {
    const sections = navigationFor({
      role: { key: "school_admin", name: "School Admin", data_scope: "all", kind: "staff" },
      permissions: everything,
      enabled_modules: [],
    });
    expect(sections.map((section) => section.label)).toEqual([
      null,
      "Academics",
      "Communication",
      "Administration",
    ]);
    expect(labels(sections)).not.toContain("Messages");
    expect(labels(sections)).toContain("Exams & Results");
  });

  it("gives a teacher the Teaching section (03/14)", () => {
    const sections = navigationFor({
      role: { key: "teacher", name: "Teacher", data_scope: "own_classes", kind: "staff" },
      permissions: { classes: ["view"], attendance: ["view"], exams: ["view"], messages: ["view"] },
      enabled_modules: ["messaging"],
    });
    expect(sections[1]?.label).toBe("Teaching");
    expect(labels(sections)).toEqual([
      "Dashboard",
      "My Classes",
      "Attendance",
      "Gradebook",
      "Messages",
    ]);
  });

  it("lists Lesson Notes after the Gradebook for teachers who write them", () => {
    const sections = navigationFor({
      role: { key: "teacher", name: "Teacher", data_scope: "own_classes", kind: "staff" },
      permissions: { exams: ["view"], lesson_notes: ["view", "create"] },
      enabled_modules: [],
    });
    expect(labels(sections)).toEqual(["Dashboard", "Gradebook", "Lesson Notes"]);
  });

  it("shows Reports & Analytics to people who may export", () => {
    const sections = navigationFor({
      role: { key: "accountant", name: "Accountant", data_scope: "all", kind: "staff" },
      permissions: { fees: ["view", "export"] },
      enabled_modules: ["fees"],
    });
    expect(labels(sections)).toEqual(["Dashboard", "Fees & Payments", "Reports & Analytics"]);
  });

  it("opens Settings for anyone with one of its parts", () => {
    const sections = navigationFor({
      role: { key: "accountant", name: "Accountant", data_scope: "all", kind: "staff" },
      permissions: { audit_log: ["view"] },
      enabled_modules: [],
    });
    expect(labels(sections)).toEqual(["Dashboard", "Settings"]);
  });
});

describe("activeHref", () => {
  it("marks the deepest matching link", () => {
    const sections = navigationFor({
      role: { key: "school_admin", name: "School Admin", data_scope: "all", kind: "staff" },
      permissions: everything,
      enabled_modules: [],
    });
    expect(activeHref("/students/abc", sections)).toBe("/students");
    expect(activeHref("/dashboard", sections)).toBe("/dashboard");
    expect(activeHref("/profile", sections)).toBeNull();
  });
});
