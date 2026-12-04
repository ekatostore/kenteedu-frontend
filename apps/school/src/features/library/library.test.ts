import { describe, expect, it } from "vitest";

import { loanLine, parseNumbers } from "./library";

describe("parseNumbers", () => {
  it("reads numbers scanned one per line or typed with commas, once each", () => {
    expect(parseNumbers("lib-00001\nLIB-00002, lib-00001  NB-7")).toEqual([
      "LIB-00001",
      "LIB-00002",
      "NB-7",
    ]);
    expect(parseNumbers("  ")).toEqual([]);
  });
});

describe("loanLine", () => {
  const base = { due_on: "2026-12-17", returned_on: null, days_late: 0, outcome_label: "On loan" };
  it("says when a book is due, how late it is, or when it came back", () => {
    expect(loanLine({ ...base, outcome: "out" })).toBe("Due 17 Dec");
    expect(loanLine({ ...base, outcome: "out", days_late: 1 })).toBe("1 day late · was due 17 Dec");
    expect(
      loanLine({
        ...base,
        outcome: "returned",
        outcome_label: "Returned",
        returned_on: "2026-12-04",
      }),
    ).toBe("Returned 4 Dec");
  });
});
