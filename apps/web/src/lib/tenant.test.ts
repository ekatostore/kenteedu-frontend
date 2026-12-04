import { describe, expect, it } from "vitest";

import { isSchoolSlug, normalizeSchoolAddress, schoolHost, schoolUrl } from "./tenant";

const ROOT = "schools.example.com";

describe("normalizeSchoolAddress", () => {
  it.each([
    ["northbridge", "northbridge"],
    ["  Northbridge ", "northbridge"],
    ["northbridge.schools.example.com", "northbridge"],
    ["https://Northbridge.schools.example.com/sign-in?x=1", "northbridge"],
    ["northbridge.other-host.com", "northbridge"],
    ["tema-hills", "tema-hills"],
    ["accragrace.localhost:3000", "accragrace"],
  ])("%j → %j", (input, expected) => {
    expect(normalizeSchoolAddress(input, ROOT)).toBe(expected);
  });

  it.each([
    "",
    "Northbridge Academy", // a name, not an address
    "a", // too short
    "-northbridge",
    "north_bridge",
    "www.schools.example.com",
    "api",
    "x".repeat(41),
  ])("returns null for %j", (input) => {
    expect(normalizeSchoolAddress(input, ROOT)).toBeNull();
  });
});

describe("isSchoolSlug", () => {
  it("accepts 2–40 lowercase letters, digits and hyphens", () => {
    expect(isSchoolSlug("ab")).toBe(true);
    expect(isSchoolSlug("x".repeat(40))).toBe(true);
    expect(isSchoolSlug("Ab")).toBe(false);
    expect(isSchoolSlug("admin")).toBe(false);
  });
});

describe("school addresses", () => {
  it("builds the host and URL from the configured root domain", () => {
    expect(schoolHost("northbridge", ROOT)).toBe("northbridge.schools.example.com");
    // The test environment uses http://localhost:3000 and root localhost:3000.
    expect(schoolUrl("northbridge", "dashboard")).toBe(
      "http://northbridge.localhost:3000/dashboard",
    );
  });
});
