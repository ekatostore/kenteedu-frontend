/**
 * 02/07 as plain data: a plan card's form, its checks and what "Save pricing" sends.
 */

import type { AddOn, AddOnInput, Plan, PlanChanges, Policy, PolicyChanges } from "./api";

export interface PlanForm {
  code: string;
  label: string;
  per: string;
  price_per_student: string;
  minimum_charge: string;
  grace_days: string;
  free_sms_credits: string;
  includes_optional_modules: boolean;
  available_for_new: boolean;
  is_active: boolean;
}

export type PlanErrors = Partial<Record<keyof PlanForm, string>>;

/** "25.00" → "25.00"; "2500.00" → "2,500" for the minimum charge as 02/07 shows it. */
function plainAmount(value: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  return Number.isInteger(amount) ? amount.toLocaleString("en-GH") : amount.toFixed(2);
}

export function planForm(plan: Plan): PlanForm {
  return {
    code: plan.code,
    label: plan.label,
    per: plan.per,
    price_per_student: Number(plan.price_per_student).toFixed(2),
    minimum_charge: plainAmount(plan.minimum_charge),
    grace_days: String(plan.grace_days),
    free_sms_credits: plan.free_sms_credits.toLocaleString("en-GH"),
    includes_optional_modules: plan.includes_optional_modules,
    available_for_new: plan.available_for_new,
    is_active: plan.is_active,
  };
}

export function emptyPlanForm(): PlanForm {
  return {
    code: "",
    label: "",
    per: "term",
    price_per_student: "",
    minimum_charge: "0",
    grace_days: "14",
    free_sms_credits: "0",
    includes_optional_modules: true,
    available_for_new: true,
    is_active: true,
  };
}

/** "1,500.50" → 1500.5; anything that isn't a number → NaN. */
export function parseAmount(value: string): number {
  const cleaned = value.replace(/[,\s]/g, "").replace(/^GH₵/i, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

export function validatePlan(form: PlanForm, { isNew = false } = {}): PlanErrors {
  const errors: PlanErrors = {};
  if (isNew && !/^[a-z0-9][a-z0-9-_]{0,19}$/.test(form.code)) {
    errors.code = "Use up to 20 lowercase letters, numbers, hyphens or underscores.";
  }
  if (form.label.trim().length < 2) errors.label = "Name the plan.";
  const price = parseAmount(form.price_per_student);
  if (!Number.isFinite(price) || price < 0 || price > 10_000) {
    errors.price_per_student = "Enter a price from 0 to 10,000.";
  }
  const minimum = parseAmount(form.minimum_charge);
  if (!Number.isFinite(minimum) || minimum < 0) errors.minimum_charge = "Enter 0 or more.";
  const sms = parseAmount(form.free_sms_credits.replace(/per (term|year)/i, ""));
  if (!Number.isInteger(sms) || sms < 0)
    errors.free_sms_credits = "Enter a whole number, 0 or more.";
  return errors;
}

export function planChanges(form: PlanForm): PlanChanges {
  return {
    code: form.code.trim(),
    label: form.label.trim(),
    per: form.per,
    price_per_student: parseAmount(form.price_per_student).toFixed(2),
    minimum_charge: parseAmount(form.minimum_charge).toFixed(2),
    grace_days: Number(form.grace_days),
    free_sms_credits: parseAmount(form.free_sms_credits),
    includes_optional_modules: form.includes_optional_modules,
    available_for_new: form.available_for_new,
    is_active: form.is_active,
  };
}

export function policyForm(policy: Policy): PolicyChanges {
  return {
    after_grace: policy.after_grace,
    send_reminders: policy.send_reminders,
    company_address: policy.company_address,
    bank_details: policy.bank_details,
  };
}

/** The API's "plans.1.price_per_student" → the second card's price field. */
export function planErrorsFromApi(
  fieldErrors: Readonly<Record<string, readonly string[]>>,
  codes: readonly string[],
): Record<string, PlanErrors> {
  const found: Record<string, PlanErrors> = {};
  for (const [path, messages] of Object.entries(fieldErrors)) {
    const match = /^plans\.(\d+)\.(\w+)$/.exec(path);
    if (!match || !messages[0]) continue;
    const code = codes[Number(match[1])];
    if (code === undefined) continue;
    found[code] = { ...found[code], [match[2] as keyof PlanForm]: messages[0] };
  }
  return found;
}

export interface AddOnForm {
  name: string;
  price: string;
  price_is_minimum: boolean;
  charge: string;
  applies_to: string;
  sms_credits: string;
  is_active: boolean;
}

export function addOnForm(addon: AddOn | null): AddOnForm {
  if (!addon) {
    return {
      name: "",
      price: "",
      price_is_minimum: false,
      charge: "once",
      applies_to: "all",
      sms_credits: "0",
      is_active: true,
    };
  }
  return {
    name: addon.name,
    price: Number(addon.price).toFixed(2),
    price_is_minimum: addon.price_is_minimum,
    charge: addon.charge,
    applies_to: addon.applies_to,
    sms_credits: String(addon.sms_credits),
    is_active: addon.is_active,
  };
}

export function validateAddOn(form: AddOnForm): Partial<Record<keyof AddOnForm, string>> {
  const errors: Partial<Record<keyof AddOnForm, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Name the add-on.";
  const price = parseAmount(form.price);
  if (!Number.isFinite(price) || price < 0) errors.price = "Enter a price, 0 or more.";
  const sms = parseAmount(form.sms_credits);
  if (!Number.isInteger(sms) || sms < 0) errors.sms_credits = "Enter a whole number, 0 or more.";
  return errors;
}

export function addOnInput(form: AddOnForm): AddOnInput {
  return {
    name: form.name.trim(),
    price: parseAmount(form.price).toFixed(2),
    price_is_minimum: form.price_is_minimum,
    charge: form.charge,
    applies_to: form.applies_to,
    sms_credits: parseAmount(form.sms_credits),
    is_active: form.is_active,
  };
}

export const ADDON_CHARGES = [
  { code: "once", label: "One-off purchase" },
  { code: "term", label: "Every term" },
  { code: "year", label: "Every year" },
] as const;

export const ADDON_APPLIES = [
  { code: "all", label: "Both plans" },
  { code: "term", label: "Term plan" },
  { code: "yearly", label: "Yearly plan" },
  { code: "none", label: "One-off" },
] as const;
