import { describe, expect, it } from "vitest";

import { logoProblem, profileInput, validateProfile, type ProfileValues } from "./profile-form";
import { nextSection } from "./sections";
import { around, stepBySlug, stepPath } from "./steps";
import { teamErrorsFromApi, teamInput, validateTeam } from "./team-form";
import {
  breakText,
  suggestYear,
  validateYear,
  withoutTerm,
  withTermCount,
  yearInput,
} from "./year-form";

describe("steps", () => {
  it("knows each step's address and neighbours", () => {
    expect(stepBySlug("academic-year")?.key).toBe("academic_year");
    expect(stepBySlug("nope")).toBeNull();
    expect(stepPath("review")).toBe("/setup/review");
    const middle = around("modules");
    expect([middle.number, middle.previous?.key, middle.next?.key]).toEqual([
      3,
      "academic_year",
      "classes",
    ]);
    expect(around("profile").previous).toBeNull();
    expect(around("review").next).toBeNull();
  });
});

const profile: ProfileValues = {
  name: "Northbridge Academy",
  short_name: "nba",
  school_type: "basic-jhs",
  ownership: "private",
  motto: "Knowledge · Character",
  year_founded: "1998",
  email: "Info@Northbridge.edu.gh",
  phone: "030 222 4580",
  website: "",
  region: "Greater Accra",
  city: "East Legon, Accra",
  digital_address: "ga-492-7781",
  street_address: "14 Lagos Avenue",
};

describe("profile step", () => {
  it("needs the basics to continue, but not for a draft", () => {
    const blank = { ...profile, name: "", email: "", phone: "" };
    expect(Object.keys(validateProfile(blank, { draft: false, thisYear: 2026 }))).toEqual([
      "name",
      "email",
      "phone",
    ]);
    expect(validateProfile(blank, { draft: true, thisYear: 2026 })).toEqual({});
  });

  it("checks the formats the API checks", () => {
    const errors = validateProfile(
      { ...profile, year_founded: "2030", digital_address: "GA4927781", website: "northbridge" },
      { draft: false, thisYear: 2026 },
    );
    expect(Object.keys(errors).sort()).toEqual(["digital_address", "website", "year_founded"]);
  });

  it("tidies what it sends, leaving out an empty phone", () => {
    const body = profileInput(profile);
    expect(body).toMatchObject({
      short_name: "NBA",
      email: "info@northbridge.edu.gh",
      digital_address: "GA-492-7781",
      year_founded: 1998,
    });
    expect("phone" in profileInput({ ...profile, phone: " " })).toBe(false);
  });

  it("accepts PNG and SVG logos under 1 MB", () => {
    expect(logoProblem({ name: "crest.png", type: "image/png", size: 200_000 })).toBeNull();
    expect(logoProblem({ name: "crest.svg", type: "", size: 1_000 })).toBeNull();
    expect(logoProblem({ name: "crest.jpg", type: "image/jpeg", size: 1_000 })).toMatch(/PNG/);
    expect(logoProblem({ name: "big.png", type: "image/png", size: 2_000_000 })).toMatch(/1 MB/);
  });
});

describe("academic year step", () => {
  const year = suggestYear(new Date("2026-08-20T00:00:00Z"));

  it("suggests September to July with three terms", () => {
    expect(year.name).toBe("2026/2027");
    expect(year.terms.map((term) => term.starts_on)).toEqual([
      "2026-09-08",
      "2027-01-12",
      "2027-04-27",
    ]);
    expect(suggestYear(new Date("2026-03-01T00:00:00Z")).name).toBe("2025/2026");
    expect(validateYear(year)).toEqual({});
  });

  it("explains problems the way the API does", () => {
    const errors = validateYear({
      ...year,
      name: "2026/2028",
      terms: [
        { ...year.terms[0]!, break_starts_on: "2026-10-26", break_ends_on: "" },
        { ...year.terms[1]!, starts_on: "2026-12-01" },
      ],
      class_score_weight: 40,
    });
    expect(errors.name).toMatch(/two years in a row/);
    expect(errors["terms.0.break"]).toMatch(/both dates/);
    expect(errors["terms.1.starts_on"]).toMatch(/after Term 1 ends/);
    expect(errors.weights).toMatch(/add up to 100/);
  });

  it("adds and removes terms, keeping the dates", () => {
    expect(withTermCount(year.terms, 4)).toHaveLength(4);
    expect(withTermCount(year.terms, 4)[3]?.name).toBe("Term 4");
    expect(withTermCount(year.terms, 2)[1]?.starts_on).toBe("2027-01-12");
    const two = withoutTerm(year.terms, 0);
    expect(two.map((term) => [term.name, term.starts_on])).toEqual([
      ["Term 1", "2027-01-12"],
      ["Term 2", "2027-04-27"],
    ]);
  });

  it("sends empty breaks as null", () => {
    const body = yearInput(year);
    expect(body.year.terms[0]).toMatchObject({ name: "Term 1", break_starts_on: null });
    expect(body.grading).toEqual({ preset: "ges_basic", class_score_weight: 30, exam_weight: 70 });
    expect(breakText({ break_starts_on: "2026-10-26", break_ends_on: "2026-10-30" })).toBe(
      "26 – 30 Oct",
    );
    expect(breakText({ break_starts_on: "", break_ends_on: "" })).toBe("Not set");
  });
});

describe("team step", () => {
  const roles = ["teacher", "accountant"];

  it("ignores blank rows and checks the others", () => {
    const rows = [
      { full_name: "Kojo Mensah", identifier: "k.mensah@northbridge.edu.gh", role: "teacher" },
      { full_name: "", identifier: "", role: "" },
      { full_name: "A", identifier: "nope", role: "librarian" },
      { full_name: "Kojo Again", identifier: "K.Mensah@northbridge.edu.gh", role: "teacher" },
    ];
    const errors = validateTeam(rows, roles);
    expect(Object.keys(errors)).toEqual(["2", "3"]);
    expect(errors[2]).toEqual({
      full_name: "Enter their full name.",
      identifier: "Enter an email address or a Ghana phone number.",
      role: "Choose a role.",
    });
    expect(errors[3]?.identifier).toBe("This person is listed twice.");
  });

  it("puts the API's row errors back on the rows shown", () => {
    const { rows, positions } = teamInput([
      { full_name: "", identifier: "", role: "" },
      { full_name: " Abena  Darko ", identifier: "024 551 2093", role: "accountant" },
    ]);
    expect(rows).toEqual([
      { full_name: "Abena Darko", identifier: "024 551 2093", role: "accountant" },
    ]);
    expect(teamErrorsFromApi({ "rows.0.role": ["Choose a role."] }, positions)).toEqual({
      1: { role: "Choose a role." },
    });
  });
});

describe("nextSection", () => {
  it("takes the first free letter", () => {
    expect(nextSection([])).toBe("A");
    expect(nextSection(["A", "b"])).toBe("C");
    expect(nextSection(["A", "C"])).toBe("B");
  });
});
