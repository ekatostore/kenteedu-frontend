import { describe, expect, it } from "vitest";

import {
  attendanceText,
  messageSearch,
  studentFiltersFrom,
  studentQuery,
  studentSearch,
  studentsFromSearch,
} from "./filters";
import {
  ageOn,
  emptyGuardian,
  emptyHealth,
  emptyStudent,
  enrollInput,
  errorsFromApi,
  updateInput,
  validateGuardians,
  validateLeave,
  validateStudent,
} from "./student-form";

const TODAY = "2026-11-23";

const kwabena = {
  ...emptyStudent(TODAY),
  first_name: "Kwabena",
  last_name: "Owusu",
  date_of_birth: "2014-02-06",
  gender: "male",
  school_class: "c1",
};

describe("students list filters", () => {
  it("defaults to active students and keeps the rest in the address", () => {
    const filters = studentFiltersFrom(new URLSearchParams("q=efua&gender=female&page=3"));
    expect(filters).toEqual({ q: "efua", class: "", status: "active", gender: "female", page: 3 });
    expect(studentSearch(filters)).toBe("?q=efua&gender=female&page=3");
    expect(studentSearch({ ...filters, status: "left", page: 1 })).toBe(
      "?q=efua&status=left&gender=female",
    );
    expect(studentQuery({ ...filters, q: " " }).q).toBe(undefined);
    expect(studentFiltersFrom(new URLSearchParams("status=nonsense")).status).toBe("active");
  });
});

describe("enrollment", () => {
  it("works out ages from dates", () => {
    expect(ageOn("2013-03-14", TODAY)).toBe(13);
    expect(ageOn("2013-11-24", TODAY)).toBe(12);
    expect(ageOn("", TODAY)).toBe(null);
  });

  it("checks the student, the guardians and leaving", () => {
    expect(validateStudent(kwabena, TODAY)).toEqual({});
    expect(Object.keys(validateStudent(emptyStudent(TODAY), TODAY)).sort()).toEqual([
      "date_of_birth",
      "first_name",
      "gender",
      "last_name",
      "school_class",
    ]);
    expect(
      validateStudent({ ...kwabena, date_of_birth: "2026-01-01" }, TODAY).date_of_birth,
    ).toBeTruthy();
    expect(validateGuardians([], false).guardians).toBeTruthy();
    expect(validateGuardians([], true)).toEqual({});
    const guardian = { ...emptyGuardian(true), full_name: "Adjoa Owusu", phone: "0247781024" };
    expect(validateGuardians([guardian], false)).toEqual({});
    expect(Object.keys(validateGuardians([{ ...guardian, phone: "12" }], false))).toEqual([
      "guardians.0.phone",
    ]);
    expect(validateGuardians([{ ...guardian, mode: "existing" }], false)).toEqual({
      "guardians.0.existing": "Find and choose the guardian.",
    });
    expect(
      validateLeave({ reason: "transfer", last_day: "2026-12-18", new_school: "", note: "" }),
    ).toEqual({
      new_school: "Which school are they going to?",
    });
  });

  it("builds the request bodies", () => {
    const guardian = { ...emptyGuardian(true), full_name: " Adjoa  Owusu ", phone: "0247781024" };
    const body = enrollInput(kwabena, [guardian], emptyHealth(), {
      draft: false,
      allowOverCapacity: false,
    });
    expect(body.guardians).toEqual([
      {
        relationship: "Mother",
        is_primary: true,
        can_pick_up: true,
        invite_to_portal: true,
        new: {
          full_name: "Adjoa Owusu",
          phone: "0247781024",
          email: "",
          occupation: "",
          address: "",
        },
      },
    ]);
    expect("health" in body).toBe(false);
    expect("admission_number" in body).toBe(false);
    const existing = {
      ...emptyGuardian(false),
      mode: "existing" as const,
      existing: { id: "g1", name: "Kofi" },
    };
    expect(
      enrollInput(kwabena, [existing], null, { draft: true, allowOverCapacity: true }).guardians,
    ).toEqual([
      {
        relationship: "Father",
        is_primary: false,
        can_pick_up: true,
        invite_to_portal: false,
        guardian: "g1",
      },
    ]);
    expect(updateInput({ ...kwabena, house: "Aggrey" }, kwabena, null, null, false)).toEqual({
      house: "Aggrey",
    });
    expect(updateInput({ ...kwabena, school_class: "c2" }, kwabena, null, null, true)).toEqual({
      school_class: "c2",
      allow_over_capacity: true,
    });
  });

  it("puts the API's errors on the right fields", () => {
    expect(
      errorsFromApi({
        "guardians.0.new.phone": ["Bad"],
        "guardians.1.guardian": ["Gone"],
        school_class: ["Full"],
      }),
    ).toEqual({ "guardians.0.phone": "Bad", "guardians.1.existing": "Gone", school_class: "Full" });
  });
});

describe("the students list's extras", () => {
  const a = "3f2a8c1e-0b7d-4e6a-9c1f-2d3e4f5a6b7c";
  const b = "9b1c2d3e-4f5a-4b6c-8d7e-0f1a2b3c4d5e";

  it("hands chosen students to the announcement composer", () => {
    expect(messageSearch([a, b, a])).toBe(`?students=${a},${b}`);
    expect(messageSearch([])).toBe("");
    expect(studentsFromSearch(new URLSearchParams(`students=${a},nonsense,${b},${a}`))).toEqual([
      a,
      b,
    ]);
    expect(studentsFromSearch(new URLSearchParams(""))).toEqual([]);
  });

  it("writes the attendance rate", () => {
    expect(attendanceText(96)).toBe("96%");
    expect(attendanceText(88.5)).toBe("88.5%");
    expect(attendanceText(null)).toBe("—");
  });
});
