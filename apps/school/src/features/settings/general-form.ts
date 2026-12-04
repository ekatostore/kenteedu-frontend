import { profileInput, validateProfile, type ProfileValues } from "@/features/setup/profile-form";

/** Settings → General (09/02): the school profile, branding and localisation. */
export interface GeneralValues extends ProfileValues {
  primary_colour: string;
  accent_colour: string;
  report_footer: string;
  time_zone: string;
  date_format: string;
  sms_sender_name: string;
}

export type GeneralErrors = Partial<Record<keyof GeneralValues, string>>;

export const GENERAL_FIELDS = [
  "name",
  "short_name",
  "school_type",
  "ownership",
  "motto",
  "year_founded",
  "email",
  "phone",
  "website",
  "region",
  "city",
  "digital_address",
  "street_address",
  "primary_colour",
  "accent_colour",
  "report_footer",
  "time_zone",
  "date_format",
  "sms_sender_name",
] as const satisfies readonly (keyof GeneralValues)[];

/** The API's choices (backend apps/school/serializers.py). */
export const DATE_FORMATS = [
  { value: "d_mmm_yyyy", label: "23 Nov 2026" },
  { value: "dd_mm_yyyy", label: "23/11/2026" },
  { value: "yyyy_mm_dd", label: "2026-11-23" },
] as const;

export const TIME_ZONES = [{ value: "Africa/Accra", label: "Africa/Accra (GMT)" }] as const;

const COLOUR = /^#[0-9A-Fa-f]{6}$/;
const SENDER = /^[A-Za-z0-9 ]{3,11}$/;

export interface GeneralSource {
  name: string;
  short_name: string;
  school_type: string;
  ownership: string;
  motto: string;
  year_founded: number | null;
  email: string;
  phone: string;
  phone_display: string;
  website: string;
  region: string;
  city: string;
  digital_address: string;
  street_address: string;
  primary_colour: string;
  accent_colour: string;
  report_footer: string;
  time_zone: string;
  date_format: string;
  sms_sender_name: string;
}

export function generalValues(profile: GeneralSource): GeneralValues {
  return {
    name: profile.name,
    short_name: profile.short_name,
    school_type: profile.school_type,
    ownership: profile.ownership,
    motto: profile.motto,
    year_founded: profile.year_founded === null ? "" : String(profile.year_founded),
    email: profile.email,
    phone: profile.phone_display || profile.phone,
    website: profile.website,
    region: profile.region,
    city: profile.city,
    digital_address: profile.digital_address,
    street_address: profile.street_address,
    primary_colour: profile.primary_colour || "#123B2A",
    accent_colour: profile.accent_colour || "#E3A72F",
    report_footer: profile.report_footer,
    time_zone: profile.time_zone || "Africa/Accra",
    date_format: profile.date_format || "d_mmm_yyyy",
    sms_sender_name: profile.sms_sender_name,
  };
}

/** The API's checks, so problems show before saving. Name, email and phone are required. */
export function validateGeneral(values: GeneralValues, thisYear: number): GeneralErrors {
  const errors: GeneralErrors = validateProfile(values, { draft: false, thisYear });
  for (const field of ["primary_colour", "accent_colour"] as const) {
    if (!COLOUR.test(values[field].trim())) errors[field] = "Use a colour like #123B2A.";
  }
  const sender = values.sms_sender_name.trim();
  if (sender && !SENDER.test(sender)) {
    errors.sms_sender_name = "Use 3–11 letters or numbers.";
  }
  if (values.report_footer.length > 120) {
    errors.report_footer = "Keep the footer under 120 characters.";
  }
  return errors;
}

function body(values: GeneralValues): Record<string, unknown> {
  return {
    ...profileInput(values),
    phone: values.phone.trim(),
    primary_colour: values.primary_colour.trim().toUpperCase(),
    accent_colour: values.accent_colour.trim().toUpperCase(),
    report_footer: values.report_footer.trim(),
    time_zone: values.time_zone,
    date_format: values.date_format,
    sms_sender_name: values.sms_sender_name.trim(),
  };
}

/** Only the fields that changed (PATCH settings/general/). */
export function generalChanges(
  values: GeneralValues,
  base: GeneralValues,
): Record<string, unknown> {
  const now = body(values);
  const before = body(base);
  const changes: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(now)) {
    if (value !== before[field]) changes[field] = value;
  }
  return changes;
}
