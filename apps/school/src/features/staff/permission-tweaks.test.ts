import { describe, expect, it } from "vitest";

import { combined, difference, tick, tweakCount, tweaksFor } from "./permission-tweaks";

const teacher = { students: ["export", "view"], guardians: ["view"] };

describe("one person's permissions", () => {
  it("adds and takes away on top of the role", () => {
    const tweaks = { extra: { fees: ["view"] }, removed: { guardians: ["view"] } };
    expect(combined(teacher, tweaks)).toEqual({ students: ["export", "view"], fees: ["view"] });
    expect(tweaksFor(teacher, combined(teacher, tweaks))).toEqual(tweaks);
    expect(tweakCount(tweaks)).toBe(2);
  });

  it("follows the view rule when ticking", () => {
    const none = { extra: {}, removed: {} };
    const added = tick(teacher, none, "fees", "export", true);
    expect(added).toEqual({ extra: { fees: ["export", "view"] }, removed: {} });
    expect(difference(teacher, added, "fees", "export")).toBe("added");
    const taken = tick(teacher, none, "students", "view", false);
    expect(taken).toEqual({ extra: {}, removed: { students: ["export", "view"] } });
    expect(difference(teacher, taken, "students", "view")).toBe("removed");
    expect(tick(teacher, taken, "students", "export", true)).toEqual(none);
  });
});
