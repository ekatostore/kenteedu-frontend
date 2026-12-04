// @vitest-environment node
import { describe, expect, it } from "vitest";

import { formatCedis, formatCount, formatPercent } from "./format";

describe("formatCedis", () => {
  it("drops decimals for whole amounts", () => {
    expect(formatCedis(25)).toBe("GH₵ 25");
    expect(formatCedis(19500)).toBe("GH₵ 19,500");
  });

  it("keeps two decimals for fractional amounts", () => {
    expect(formatCedis(1250.5)).toBe("GH₵ 1,250.50");
  });

  it("can force decimals for balances and invoices", () => {
    expect(formatCedis(450, { decimals: true })).toBe("GH₵ 450.00");
  });
});

describe("formatCount and formatPercent", () => {
  it("groups thousands and rounds percentages", () => {
    expect(formatCount(1248)).toBe("1,248");
    expect(formatPercent(1 - 65 / 75)).toBe("13%");
  });
});
