import { describe, expect, it } from "vitest";

import { afterSignIn, isPublicPath, safeNext, signInPath } from "./paths";

describe("safeNext", () => {
  it("keeps paths in this app and refuses everything else", () => {
    expect(safeNext("/students?class=jhs-2b")).toBe("/students?class=jhs-2b");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("/\\evil.example")).toBe("/dashboard");
    expect(safeNext("/sign-in?next=/x")).toBe("/dashboard");
    expect(safeNext("/")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
  });
});

describe("signInPath", () => {
  it("carries where to come back to, and whether the session ended", () => {
    expect(signInPath("/dashboard")).toBe("/sign-in");
    expect(signInPath("/students", { ended: true })).toBe("/sign-in?next=%2Fstudents&ended=1");
  });
});

describe("afterSignIn", () => {
  it("sends a new admin to setup, otherwise back where they were going", () => {
    expect(afterSignIn("/setup", "/students")).toBe("/setup");
    expect(afterSignIn("/dashboard", "/students")).toBe("/students");
    expect(afterSignIn("/dashboard", null)).toBe("/dashboard");
  });

  it("knows the signed-out pages", () => {
    expect(isPublicPath("/reset-password")).toBe(true);
    expect(isPublicPath("/students")).toBe(false);
  });
});
