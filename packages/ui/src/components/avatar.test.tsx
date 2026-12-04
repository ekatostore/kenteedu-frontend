import { describe, expect, it } from "vitest";

import { initialsOf, toneFor } from "./avatar";

describe("initialsOf", () => {
  it("takes the first two words", () => {
    expect(initialsOf("Northbridge Academy")).toBe("NA");
    expect(initialsOf("Tema International School")).toBe("TI");
    expect(initialsOf("  kumasiroyal ")).toBe("KU");
    expect(initialsOf("")).toBe("?");
  });

  it("gives a name the same colour every time", () => {
    expect(toneFor("Selasi Amedzro")).toBe(toneFor("Selasi Amedzro"));
  });
});
