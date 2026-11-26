// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readPrefill } from "./prefill";
import { emptyJoinRequest, joinRequestSchema, type JoinRequestInput } from "./schema";

const valid: JoinRequestInput = {
  ...emptyJoinRequest,
  schoolName: "  Accra Grace Academy ",
  schoolType: "basic-jhs",
  region: "Greater Accra",
  city: "Madina, Accra",
  studentBand: "500-999",
  website: "accragrace.edu.gh",
  fullName: "Kwabena Asiedu",
  role: "head",
  phone: "024 813 5520",
  email: " K.Asiedu@AccraGrace.edu.gh ",
  plan: "yearly",
  modules: ["fees", "transport", "not-a-module"],
  consent: true,
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-25T09:00:00Z")); // a Wednesday
});

afterEach(() => {
  vi.useRealTimers();
});

/** First message per field — the one the form shows. */
function issuesFor(input: JoinRequestInput): Record<string, string> {
  const result = joinRequestSchema.safeParse(input);
  if (result.success) return {};
  const issues: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join(".");
    issues[path] ??= issue.message;
  }
  return issues;
}

describe("joinRequestSchema", () => {
  it("cleans and normalises a valid request", () => {
    const result = joinRequestSchema.parse(valid);

    expect(result).toMatchObject({
      schoolName: "Accra Grace Academy",
      website: "https://accragrace.edu.gh",
      phone: "+233248135520",
      email: "k.asiedu@accragrace.edu.gh",
      modules: ["fees", "transport"],
      currentSystem: undefined,
      preferredDate: undefined,
    });
  });

  it("explains every missing required answer", () => {
    const issues = issuesFor(emptyJoinRequest);
    expect(issues).toMatchObject({
      schoolName: "Enter your school’s name.",
      schoolType: "Choose the type of school.",
      region: "Choose your region.",
      phone: "Enter a phone number we can call.",
      plan: "Choose a plan, or “Not sure yet”.",
      consent: "Please agree so our team can contact you.",
    });
  });

  it("rejects numbers that aren't Ghanaian", () => {
    expect(issuesFor({ ...valid, phone: "+44 20 7946 0958" }).phone).toMatch(/Ghana phone number/);
  });

  it.each([
    ["2026-11-24", /today or a later date/],
    ["2026-11-28", /Monday to Friday/],
    ["2027-06-01", /next 3 months/],
  ])("rejects a preferred date of %s", (date, message) => {
    expect(issuesFor({ ...valid, preferredDate: date }).preferredDate).toMatch(message);
  });

  it("accepts a working day in the next three months", () => {
    expect(issuesFor({ ...valid, preferredDate: "2026-11-26" })).toEqual({});
  });

  it("only offers school visits in Greater Accra", () => {
    expect(
      issuesFor({ ...valid, contactMethod: "visit", region: "Ashanti" }).contactMethod,
    ).toMatch(/only available in Greater Accra/);
    expect(issuesFor({ ...valid, contactMethod: "visit" })).toEqual({});
  });
});

describe("readPrefill", () => {
  it("reads the plan and turns a student count into a band", () => {
    expect(readPrefill("?plan=yearly&students=650")).toEqual({
      plan: "yearly",
      studentBand: "500-999",
    });
    expect(readPrefill("?students=2400")).toEqual({ studentBand: "2000-plus" });
  });

  it("ignores values it doesn't recognise", () => {
    expect(readPrefill("?plan=gold&students=lots")).toEqual({});
  });
});
