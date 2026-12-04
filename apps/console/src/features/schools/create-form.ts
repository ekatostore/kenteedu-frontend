/**
 * The create-school form (02/04) as plain data: starting values, checks, the first-invoice
 * estimate and what's sent to the API. No React here, so it's easy to test.
 */

import { cedis, longDate, parseDay } from "@/lib/format";
import { isGhanaPhone } from "@/lib/phone";

import type { CreateSchoolInput, SchoolDraft, SchoolOptions } from "./api";

export interface CreateValues {
  name: string;
  school_type: string;
  region: string;
  city: string;
  official_email: string;
  phone: string;
  slug: string;
  admin_name: string;
  admin_email: string;
  admin_phone: string;
  send_invitation: boolean;
  plan: string;
  estimated_students: string;
  starts_on: string;
  trial_days: string;
  discount: string;
  database_server: string;
  seed_defaults: boolean;
  allowed_modules: string[];
}

export type CreateField = keyof CreateValues;
export type CreateErrors = Partial<Record<CreateField, string>>;

/** Fields in the order they appear, for the error summary. */
export const FIELD_ORDER: CreateField[] = [
  "name",
  "school_type",
  "region",
  "city",
  "official_email",
  "phone",
  "slug",
  "admin_name",
  "admin_email",
  "admin_phone",
  "plan",
  "estimated_students",
  "starts_on",
  "trial_days",
  "discount",
  "database_server",
  "allowed_modules",
];

const FILLER = new Set([
  "school",
  "the",
  "academy",
  "international",
  "complex",
  "basic",
  "and",
  "of",
]);

/**
 * A subdomain from the school's name, as the API suggests it: "St. Monica’s Prep School" →
 * "stmonicasprep". The API still checks it's free.
 */
export function slugFrom(name: string): string {
  const words = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/-/g, " ")
    .replace(/[^a-z0-9 ]+/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const core = words.filter((word) => !FILLER.has(word));
  return (core.length > 0 ? core : words).join("").slice(0, 30);
}

/** "tema-hills" → "tenant_tema_hills" (02/04 shows it; the API makes the real one). */
export function databaseNameFor(slug: string): string {
  return slug ? `tenant_${slug.replace(/-/g, "_")}` : "";
}

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

/** Ghana's date today ("2026-11-29"): Ghana keeps GMT all year. */
export function today(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function initialValues(
  options: SchoolOptions,
  draft: SchoolDraft | undefined,
  now: Date = new Date(),
): CreateValues {
  const plan =
    options.plans.find((option) => option.code === draft?.subscription.plan)?.code ??
    options.plans.find((option) => option.code === "term")?.code ??
    options.plans[0]?.code ??
    "";
  const trial = draft?.subscription.trial_days ?? (options.trial_days.includes(14) ? 14 : 0);
  return {
    name: draft?.name ?? "",
    school_type: draft?.school_type ?? "",
    region: draft?.region ?? "",
    city: draft?.city ?? "",
    official_email: draft?.official_email ?? "",
    phone: draft?.phone ?? "",
    slug: draft?.slug ?? "",
    admin_name: draft?.admin.full_name ?? "",
    admin_email: draft?.admin.email ?? "",
    admin_phone: draft?.admin.phone ?? "",
    send_invitation: draft?.send_invitation ?? true,
    plan,
    estimated_students: draft ? String(draft.subscription.estimated_students) : "",
    starts_on: today(now),
    trial_days: String(trial),
    discount: draft?.subscription.discount ?? "none",
    database_server: options.servers[0]?.name ?? "",
    seed_defaults: draft?.seed_defaults ?? true,
    // A request lists what the school asked for; otherwise everything but multi-campus.
    allowed_modules:
      draft && draft.allowed_modules.length > 0
        ? draft.allowed_modules
        : options.optional_modules.map((m) => m.id).filter((id) => id !== "multi-campus"),
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What's wrong before anything is sent. The API checks again (and checks the subdomain). */
export function validate(values: CreateValues): CreateErrors {
  const errors: CreateErrors = {};
  if (values.name.trim().length < 2) errors.name = "Enter the school’s name.";
  if (!EMAIL.test(values.official_email.trim())) {
    errors.official_email = "Enter the school’s email address.";
  }
  if (!isGhanaPhone(values.phone)) {
    errors.phone = "Enter the school’s Ghana phone number, like 030 330 1188.";
  }
  const slug = values.slug.trim().toLowerCase();
  if (!slug) errors.slug = "Choose the school’s web address.";
  else if (!SLUG_PATTERN.test(slug)) {
    errors.slug = "Use 2–40 lowercase letters, numbers and hyphens (not at the start or end).";
  }
  if (values.admin_name.trim().length < 2) errors.admin_name = "Enter the administrator’s name.";
  if (!EMAIL.test(values.admin_email.trim())) {
    errors.admin_email = "Enter the administrator’s email address.";
  }
  if (values.admin_phone.trim() && !isGhanaPhone(values.admin_phone)) {
    errors.admin_phone = "Enter a Ghana phone number, like 024 990 1342, or leave it empty.";
  }
  if (!values.plan) errors.plan = "Choose a plan.";
  const students = Number(values.estimated_students.replace(/,/g, ""));
  if (!Number.isInteger(students) || students < 1 || students > 20_000) {
    errors.estimated_students = "Enter about how many students, from 1 to 20,000.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.starts_on)) errors.starts_on = "Choose a start date.";
  return errors;
}

export function toInput(
  values: CreateValues,
  { requestId, draft }: { requestId: string | null; draft: boolean },
): CreateSchoolInput {
  return {
    name: values.name.trim(),
    school_type: values.school_type,
    region: values.region,
    city: values.city.trim(),
    official_email: values.official_email.trim(),
    phone: values.phone.trim(),
    slug: values.slug.trim().toLowerCase(),
    admin: {
      full_name: values.admin_name.trim(),
      email: values.admin_email.trim(),
      phone: values.admin_phone.trim(),
    },
    send_invitation: values.send_invitation,
    subscription: {
      plan: values.plan,
      estimated_students: Number(values.estimated_students.replace(/,/g, "")),
      starts_on: values.starts_on,
      trial_days: Number(values.trial_days),
      discount: values.discount,
    },
    ...(values.database_server ? { database_server: values.database_server } : {}),
    seed_defaults: values.seed_defaults,
    allowed_modules: values.allowed_modules,
    onboarding_request: requestId,
    draft,
  };
}

/** The API's field paths ("admin.email") on the form's fields ("admin_email"). */
const API_FIELDS: Record<string, CreateField> = {
  "admin.full_name": "admin_name",
  "admin.email": "admin_email",
  "admin.phone": "admin_phone",
  "subscription.plan": "plan",
  "subscription.estimated_students": "estimated_students",
  "subscription.starts_on": "starts_on",
  "subscription.trial_days": "trial_days",
  "subscription.discount": "discount",
};

export function errorsFromApi(
  fieldErrors: Readonly<Record<string, readonly string[]>>,
): CreateErrors {
  const errors: CreateErrors = {};
  for (const [path, messages] of Object.entries(fieldErrors)) {
    const field =
      API_FIELDS[path] ??
      (FIELD_ORDER.includes(path as CreateField) ? (path as CreateField) : undefined) ??
      (path.startsWith("allowed_modules") ? "allowed_modules" : undefined);
    if (field && messages[0] && !errors[field]) errors[field] = messages[0];
  }
  return errors;
}

function amount(value: number): string {
  return cedis(value).replace(/^GH₵ /, "");
}

/**
 * "650 students × GH₵ 25 = GH₵ 16,250 for Term 1, issued when the trial ends on 14 Dec 2026."
 * Null until the plan and student count make sense.
 */
export function firstInvoiceText(values: CreateValues, options: SchoolOptions): string | null {
  const plan = options.plans.find((option) => option.code === values.plan);
  const students = Number(values.estimated_students.replace(/,/g, ""));
  if (!plan || !Number.isInteger(students) || students < 1) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.starts_on)) return null;
  const price = Number(plan.price_per_student);
  const gross = students * price;
  const percent = options.discounts.find((d) => d.code === values.discount)?.percent ?? 0;
  const total = Math.round((gross * (100 - percent)) / 100);
  const trial = Number(values.trial_days) || 0;
  const issued = longDate(parseDay(addDays(values.starts_on, trial))).replace(/^\w+ /, "");
  let text = `${students.toLocaleString("en-GH")} students × GH₵ ${amount(price)} = GH₵ ${amount(gross)}`;
  if (total !== gross) text += `, GH₵ ${amount(total)} after the ${percent}% discount`;
  text += ` for ${plan.per === "term" ? "Term 1" : "the year"}, `;
  text += trial > 0 ? `issued when the trial ends on ${issued}.` : `issued on ${issued}.`;
  return text;
}

/** "Save 13%": how much cheaper a year on the yearly plan is than three terms. */
export function yearlySaving(options: SchoolOptions): number | null {
  const term = options.plans.find((plan) => plan.per === "term");
  const year = options.plans.find((plan) => plan.per === "year");
  if (!term || !year) return null;
  const threeTerms = Number(term.price_per_student) * 3;
  const saving = Math.round((1 - Number(year.price_per_student) / threeTerms) * 100);
  return saving > 0 ? saving : null;
}
