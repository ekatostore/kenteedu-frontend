import { describe, expect, it } from "vitest";

import { cedis, chargeFor, issueDefaults, partyOf, signed } from "./inventory";

describe("inventory helpers", () => {
  it("shows money and signed quantities", () => {
    expect(cedis("85.00")).toBe("GH₵ 85");
    expect(cedis("6.50")).toBe("GH₵ 6.50");
    expect(cedis(null)).toBe("");
    expect(signed(50)).toBe("+50");
    expect(signed(-130)).toBe("−130");
  });

  it("works out a student's charge", () => {
    expect(chargeFor("6.50", 3)).toBe("19.50");
    expect(chargeFor(null, 3)).toBeNull();
  });

  it("names who a movement was for", () => {
    const base = { student: null, staff: null, other: "", supplier: "" };
    expect(partyOf({ ...base, staff: { full_name: "Kojo Asare" } })).toBe("Kojo Asare");
    expect(partyOf({ ...base, supplier: "Kingdom Books" })).toBe("Kingdom Books");
  });

  it("issues what's asked for, up to what's in stock", () => {
    expect(
      issueDefaults([
        { id: 1, quantity: 40, in_stock: 100 },
        { id: 2, quantity: 5, in_stock: 3 },
      ]),
    ).toEqual({ 1: "40", 2: "3" });
  });
});
