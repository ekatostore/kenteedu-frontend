import { describe, expect, it } from "vitest";

import { senderProblem, senderState, tidySender } from "./sender-id";

describe("SMS sender ID", () => {
  it("tidies spaces the way the API keeps the name", () => {
    expect(tidySender("  Akwaaba   SCH ")).toBe("Akwaaba SCH");
  });

  it("checks a name while typing", () => {
    expect(senderProblem("AKWAABA SCH")).toBeNull();
    expect(senderProblem("  Nbridge  ")).toBeNull();
    expect(senderProblem("")).toMatch(/Enter/);
    expect(senderProblem("AB")).toMatch(/3 to 11/);
    expect(senderProblem("NORTHBRIDGE A")).toMatch(/3 to 11/);
    expect(senderProblem("NB-ACADEMY")).toMatch(/letters, numbers and spaces/);
    expect(senderProblem("2026")).toMatch(/at least one letter/);
  });

  it("says which name is in use", () => {
    expect(senderState({ own: null, request: null })).toBe("platform");
    expect(senderState({ own: null, request: { id: "r" } })).toBe("waiting");
    expect(senderState({ own: { paused: false }, request: { id: "r" } })).toBe("own");
    expect(senderState({ own: { paused: true }, request: null })).toBe("paused");
  });
});
