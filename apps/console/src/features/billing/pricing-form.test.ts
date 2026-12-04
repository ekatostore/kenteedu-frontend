import { describe, expect, it } from "vitest";

import type { Plan } from "./api";
import {
  addOnForm,
  addOnInput,
  parseAmount,
  planChanges,
  planErrorsFromApi,
  planForm,
  validateAddOn,
  validatePlan,
} from "./pricing-form";

const term: Plan = {
  code: "term",
  label: "Term plan",
  per: "term",
  cycle_label: "Every term",
  blurb: "Billed 3 times a year at the start of each term",
  price_per_student: "25.00",
  minimum_charge: "2500.00",
  grace_days: 14,
  free_sms_credits: 10000,
  includes_optional_modules: true,
  available_for_new: true,
  is_active: true,
  schools: 27,
};

describe("plan cards", () => {
  it("show amounts as 02/07 does", () => {
    const form = planForm(term);
    expect(form.price_per_student).toBe("25.00");
    expect(form.minimum_charge).toBe("2,500");
    expect(form.free_sms_credits).toBe("10,000");
    expect(form.grace_days).toBe("14");
  });

  it("send plain numbers back", () => {
    expect(planChanges(planForm(term))).toEqual({
      code: "term",
      label: "Term plan",
      per: "term",
      price_per_student: "25.00",
      minimum_charge: "2500.00",
      grace_days: 14,
      free_sms_credits: 10000,
      includes_optional_modules: true,
      available_for_new: true,
      is_active: true,
    });
  });

  it("check prices, names and codes", () => {
    expect(validatePlan(planForm(term))).toEqual({});
    const errors = validatePlan(
      {
        ...planForm(term),
        label: "",
        price_per_student: "abc",
        minimum_charge: "-1",
        free_sms_credits: "1.5",
        code: "Bad Code",
      },
      { isNew: true },
    );
    expect(Object.keys(errors).sort()).toEqual([
      "code",
      "free_sms_credits",
      "label",
      "minimum_charge",
      "price_per_student",
    ]);
  });

  it("put the API's errors on the right card", () => {
    expect(
      planErrorsFromApi(
        { "plans.1.price_per_student": ["Too high."], "policy.after_grace": ["Choose."] },
        ["term", "yearly"],
      ),
    ).toEqual({ yearly: { price_per_student: "Too high." } });
  });

  it("read amounts typed with commas or the cedi sign", () => {
    expect(parseAmount("2,500")).toBe(2500);
    expect(parseAmount("GH₵ 25.50")).toBe(25.5);
    expect(parseAmount("")).toBeNaN();
  });
});

describe("add-ons", () => {
  it("start empty, check and send", () => {
    const form = addOnForm(null);
    expect(validateAddOn(form)).toEqual({
      name: "Name the add-on.",
      price: "Enter a price, 0 or more.",
    });
    expect(addOnInput({ ...form, name: " Custom domain ", price: "300", charge: "year" })).toEqual({
      name: "Custom domain",
      price: "300.00",
      price_is_minimum: false,
      charge: "year",
      applies_to: "all",
      sms_credits: 0,
      is_active: true,
    });
  });
});
