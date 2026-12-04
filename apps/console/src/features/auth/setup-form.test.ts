import { describe, expect, it } from "vitest";

import { groupSecret } from "./setup-form";

describe("groupSecret", () => {
  it("splits the key into fours", () => {
    expect(groupSecret("JBSWY3DPEHPK3PXP")).toBe("JBSW Y3DP EHPK 3PXP");
    expect(groupSecret("ABCDEF")).toBe("ABCD EF");
  });
});
