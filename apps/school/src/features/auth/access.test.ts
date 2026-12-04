import { describe, expect, it } from "vitest";

import { access, can, moduleOn } from "./access";

const teacher = {
  permissions: { students: ["view"], attendance: ["view", "create", "edit"] },
  enabled_modules: ["messaging"],
};

describe("access", () => {
  it("reads actions from the permission map", () => {
    expect(can(teacher, "attendance", "edit")).toBe(true);
    expect(can(teacher, "students", "export")).toBe(false);
    expect(can(teacher, "fees")).toBe(false);
  });

  it("tells a turned-off module from a missing permission", () => {
    expect(moduleOn(teacher, "messages")).toBe(true);
    expect(moduleOn(teacher, "fees")).toBe(false);
    expect(moduleOn(teacher, "students")).toBe(true);
    expect(access(teacher, "fees")).toBe("module_off");
    expect(access(teacher, "users")).toBe("denied");
    expect(access(teacher, "students")).toBe("allowed");
  });
});
