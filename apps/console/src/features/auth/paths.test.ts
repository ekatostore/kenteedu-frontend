import { describe, expect, it } from "vitest";

import { safeNext, signInPath } from "./paths";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/schools?q=north")).toBe("/schools?q=north");
  });

  it("refuses other addresses and the auth pages", () => {
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext("/sign-in?next=/x")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});

describe("signInPath", () => {
  it("carries where to come back to", () => {
    expect(signInPath("/billing/invoices", { ended: true })).toBe(
      "/sign-in?next=%2Fbilling%2Finvoices&ended=1",
    );
    expect(signInPath("/")).toBe("/sign-in");
  });
});
