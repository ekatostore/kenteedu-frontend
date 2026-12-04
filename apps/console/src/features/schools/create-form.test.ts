import { describe, expect, it } from "vitest";

import type { SchoolDraft, SchoolOptions } from "./api";
import {
  addDays,
  databaseNameFor,
  errorsFromApi,
  firstInvoiceText,
  initialValues,
  slugFrom,
  toInput,
  validate,
  yearlySaving,
} from "./create-form";

const options: SchoolOptions = {
  plans: [
    { code: "term", label: "Term plan", price_per_student: "25.00", per: "term", grace_days: 14 },
    {
      code: "yearly",
      label: "Yearly plan",
      price_per_student: "65.00",
      per: "year",
      grace_days: 30,
    },
  ],
  trial_days: [0, 14, 30],
  discounts: [
    { code: "none", label: "None", percent: 0 },
    { code: "early_adopter", label: "Early adopter", percent: 10 },
  ],
  servers: [{ name: "primary", label: "Accra · primary", region: "Accra" }],
  school_types: [{ value: "basic-jhs", label: "Basic & JHS (KG – JHS 3)" }],
  optional_modules: [
    { id: "fees", label: "Fees & payments" },
    { id: "library", label: "Library" },
    { id: "multi-campus", label: "Multi-campus" },
  ],
  schema_version: "v2026.11.2",
};

const now = new Date(Date.UTC(2026, 10, 30, 10, 0));

function filled() {
  return {
    ...initialValues(options, undefined, now),
    name: "Tema International School",
    official_email: "admin@temaintl.edu.gh",
    phone: "030 330 1188",
    slug: "temaintl2",
    admin_name: "Mrs. Josephine Ankrah",
    admin_email: "j.ankrah@temaintl.edu.gh",
    estimated_students: "650",
  };
}

describe("addresses", () => {
  it("suggests a subdomain from the name, as the API does", () => {
    expect(slugFrom("St. Monica’s Prep School")).toBe("stmonicasprep");
    expect(slugFrom("Tema International School")).toBe("tema");
    expect(slugFrom("The Academy")).toBe("theacademy");
    expect(slugFrom("Ho Valley Preparatory — Comm. 18")).toBe("hovalleypreparatorycomm18");
  });

  it("names the database after the subdomain", () => {
    expect(databaseNameFor("tema-hills")).toBe("tenant_tema_hills");
    expect(databaseNameFor("")).toBe("");
  });
});

describe("starting values", () => {
  it("defaults to the term plan, a 14-day trial and every module but multi-campus", () => {
    const values = initialValues(options, undefined, now);
    expect(values.plan).toBe("term");
    expect(values.trial_days).toBe("14");
    expect(values.starts_on).toBe("2026-11-30");
    expect(values.allowed_modules).toEqual(["fees", "library"]);
    expect(values.database_server).toBe("primary");
  });

  it("starts from a join request when there is one", () => {
    const draft: SchoolDraft = {
      name: "Accra Grace Academy",
      school_type: "basic-jhs",
      region: "Greater Accra",
      city: "Madina",
      official_email: "k.asiedu@accragrace.edu.gh",
      phone: "0248135520",
      slug: "accragrace",
      admin: { full_name: "Kwabena Asiedu", email: "k.asiedu@accragrace.edu.gh", phone: "" },
      send_invitation: true,
      subscription: { plan: "yearly", estimated_students: 750, trial_days: 14, discount: "none" },
      allowed_modules: ["fees"],
      seed_defaults: true,
      onboarding_request: "8f2c1d6e-3b4a-4c5d-9e8f-0a1b2c3d4e5f",
    };
    const values = initialValues(options, draft, now);
    expect(values.plan).toBe("yearly");
    expect(values.estimated_students).toBe("750");
    expect(values.admin_name).toBe("Kwabena Asiedu");
    expect(values.allowed_modules).toEqual(["fees"]);
  });
});

describe("validate", () => {
  it("passes a complete form", () => {
    expect(validate(filled())).toEqual({});
  });

  it("explains each missing or wrong answer", () => {
    const errors = validate({
      ...filled(),
      name: "",
      phone: "12345",
      slug: "-bad-",
      admin_email: "nope",
      admin_phone: "999",
      estimated_students: "0",
    });
    expect(Object.keys(errors).sort()).toEqual([
      "admin_email",
      "admin_phone",
      "estimated_students",
      "name",
      "phone",
      "slug",
    ]);
  });

  it("accepts student counts typed with commas", () => {
    expect(validate({ ...filled(), estimated_students: "1,250" })).toEqual({});
  });
});

describe("toInput", () => {
  it("sends what the API expects", () => {
    const input = toInput(
      { ...filled(), estimated_students: "1,250", slug: "TemaIntl2" },
      {
        requestId: null,
        draft: true,
      },
    );
    expect(input.slug).toBe("temaintl2");
    expect(input.subscription).toEqual({
      plan: "term",
      estimated_students: 1250,
      starts_on: "2026-11-30",
      trial_days: 14,
      discount: "none",
    });
    expect(input.admin.full_name).toBe("Mrs. Josephine Ankrah");
    expect(input.draft).toBe(true);
    expect(input.database_server).toBe("primary");
  });
});

describe("errorsFromApi", () => {
  it("puts nested API errors on the right fields", () => {
    expect(
      errorsFromApi({
        "admin.email": ["Enter a valid email address."],
        "subscription.estimated_students": ["Ensure this value is less than or equal to 20000."],
        slug: ["Another school already uses that address."],
        "allowed_modules.0": ["Not a valid choice."],
        unrelated: ["Ignored"],
      }),
    ).toEqual({
      admin_email: "Enter a valid email address.",
      estimated_students: "Ensure this value is less than or equal to 20000.",
      slug: "Another school already uses that address.",
      allowed_modules: "Not a valid choice.",
    });
  });
});

describe("first invoice", () => {
  it("matches the sentence on 02/04", () => {
    expect(firstInvoiceText(filled(), options)).toBe(
      "650 students × GH₵ 25 = GH₵ 16,250 for Term 1, issued when the trial ends on 14 December 2026.",
    );
  });

  it("shows a discount and a yearly plan with no trial", () => {
    expect(
      firstInvoiceText(
        { ...filled(), plan: "yearly", discount: "early_adopter", trial_days: "0" },
        options,
      ),
    ).toBe(
      "650 students × GH₵ 65 = GH₵ 42,250, GH₵ 38,025 after the 10% discount for the year, issued on 30 November 2026.",
    );
  });

  it("waits for a student count", () => {
    expect(firstInvoiceText({ ...filled(), estimated_students: "" }, options)).toBeNull();
  });

  it("works out the yearly saving and dates", () => {
    expect(yearlySaving(options)).toBe(13);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});
