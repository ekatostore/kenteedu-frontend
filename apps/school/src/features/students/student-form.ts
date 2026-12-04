import { isGhanaPhone } from "@/lib/phone";

/** The enrollment form (05/03), its edit mode, and the transfer / withdraw form (05/09). */

export const RELATIONSHIPS = [
  "Mother",
  "Father",
  "Guardian",
  "Grandmother",
  "Grandfather",
  "Aunt",
  "Uncle",
  "Sibling",
  "Other",
] as const;

export const NATIONALITIES = [
  "Ghanaian",
  "Nigerian",
  "Togolese",
  "Ivorian",
  "Burkinabè",
  "Other",
] as const;

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const LEAVING_REASONS = [
  { value: "transfer", label: "Transfer to another school" },
  { value: "withdrawn", label: "Withdrawn by parent" },
  { value: "relocation", label: "Relocation" },
  { value: "other", label: "Other" },
] as const;

export interface StudentValues {
  first_name: string;
  middle_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  nationality: string;
  religion: string;
  home_languages: string;
  address: string;
  digital_address: string;
  house: string;
  admission_number: string;
  admission_date: string;
  level: string;
  school_class: string;
  previous_school: string;
}

export interface GuardianDraft {
  mode: "new" | "existing";
  existing: { id: string; name: string } | null;
  full_name: string;
  phone: string;
  email: string;
  occupation: string;
  address: string;
  relationship: string;
  is_primary: boolean;
  can_pick_up: boolean;
  invite_to_portal: boolean;
}

export interface HealthValues {
  blood_group: string;
  allergies: string;
  conditions: string;
  doctor: string;
  emergency_phone: string;
}

export type FormErrors = Record<string, string>;

export function emptyStudent(today: string): StudentValues {
  return {
    first_name: "",
    middle_name: "",
    last_name: "",
    date_of_birth: "",
    gender: "",
    nationality: "Ghanaian",
    religion: "",
    home_languages: "",
    address: "",
    digital_address: "",
    house: "",
    admission_number: "",
    admission_date: today,
    level: "",
    school_class: "",
    previous_school: "",
  };
}

export function emptyGuardian(primary: boolean): GuardianDraft {
  return {
    mode: "new",
    existing: null,
    full_name: "",
    phone: "",
    email: "",
    occupation: "",
    address: "",
    relationship: primary ? "Mother" : "Father",
    is_primary: primary,
    can_pick_up: true,
    invite_to_portal: primary,
  };
}

export const emptyHealth = (): HealthValues => ({
  blood_group: "",
  allergies: "",
  conditions: "",
  doctor: "",
  emergency_phone: "",
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DIGITAL_ADDRESS = /^[A-Za-z]{2}-?\d{3,4}-?\d{3,4}$/;

/** Whole years on `today` (both "YYYY-MM-DD"). */
export function ageOn(dateOfBirth: string, today: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null;
  const [by, bm, bd] = dateOfBirth.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  let years = ty - by;
  if (tm < bm || (tm === bm && td < bd)) years -= 1;
  return years;
}

/**
 * The API's checks (backend apps/people/serializers.py). Name, date of birth, gender and
 * class are always needed; a draft doesn't need a guardian.
 */
export function validateStudent(values: StudentValues, today: string): FormErrors {
  const errors: FormErrors = {};
  if (!values.first_name.trim()) errors.first_name = "Enter the first name.";
  if (!values.last_name.trim()) errors.last_name = "Enter the last name.";
  if (!values.date_of_birth) errors.date_of_birth = "Enter the date of birth.";
  else {
    const age = ageOn(values.date_of_birth, today);
    if (age === null || age < 1 || age > 30) {
      errors.date_of_birth = "That date of birth doesn’t look right for a student.";
    }
  }
  if (!values.gender) errors.gender = "Choose the gender.";
  if (!values.school_class) errors.school_class = "Choose the class.";
  if (values.admission_date && values.admission_date > today) {
    errors.admission_date = "The admission date can’t be in the future.";
  }
  const digital = values.digital_address.trim();
  if (digital && !DIGITAL_ADDRESS.test(digital)) {
    errors.digital_address = "A GhanaPost GPS address looks like GA-123-4567.";
  }
  return errors;
}

export function validateGuardians(guardians: GuardianDraft[], draft: boolean): FormErrors {
  const errors: FormErrors = {};
  if (!draft && guardians.length === 0) {
    errors.guardians = "Add at least one parent or guardian, or save as a draft.";
  }
  guardians.forEach((guardian, index) => {
    const key = `guardians.${index}`;
    if (guardian.mode === "existing") {
      if (!guardian.existing) errors[`${key}.existing`] = "Find and choose the guardian.";
      return;
    }
    if (guardian.full_name.trim().length < 2) errors[`${key}.full_name`] = "Enter their full name.";
    if (!guardian.phone.trim())
      errors[`${key}.phone`] = "A phone number is needed for SMS and the portal.";
    else if (!isGhanaPhone(guardian.phone))
      errors[`${key}.phone`] = "Enter a Ghana number, like 024 778 1024.";
    if (guardian.email.trim() && !EMAIL.test(guardian.email.trim())) {
      errors[`${key}.email`] = "Enter an email address like name@example.com.";
    }
  });
  return errors;
}

export function validateHealth(health: HealthValues): FormErrors {
  const errors: FormErrors = {};
  if (health.emergency_phone.trim() && !isGhanaPhone(health.emergency_phone)) {
    errors["health.emergency_phone"] = "Enter a Ghana number, like 024 410 2210.";
  }
  return errors;
}

function personal(values: StudentValues) {
  return {
    first_name: values.first_name.trim(),
    middle_name: values.middle_name.trim(),
    last_name: values.last_name.trim(),
    date_of_birth: values.date_of_birth,
    gender: values.gender,
    nationality: values.nationality,
    religion: values.religion.trim(),
    home_languages: values.home_languages.trim(),
    address: values.address.trim(),
    digital_address: values.digital_address.trim().toUpperCase(),
    house: values.house.trim(),
    previous_school: values.previous_school.trim(),
  };
}

export function guardianInput(guardian: GuardianDraft) {
  const link = {
    relationship: guardian.relationship,
    is_primary: guardian.is_primary,
    can_pick_up: guardian.can_pick_up,
    invite_to_portal: guardian.invite_to_portal,
  };
  if (guardian.mode === "existing" && guardian.existing) {
    return { ...link, guardian: guardian.existing.id };
  }
  return {
    ...link,
    new: {
      full_name: guardian.full_name.trim().replace(/\s+/g, " "),
      phone: guardian.phone.trim(),
      email: guardian.email.trim(),
      occupation: guardian.occupation.trim(),
      address: guardian.address.trim(),
    },
  };
}

function healthInput(health: HealthValues) {
  return {
    blood_group: health.blood_group,
    allergies: health.allergies.trim(),
    conditions: health.conditions.trim(),
    doctor: health.doctor.trim(),
    emergency_phone: health.emergency_phone.trim(),
  };
}

const hasHealth = (health: HealthValues) => Object.values(health).some((value) => value.trim());

/** POST students/. */
export function enrollInput(
  values: StudentValues,
  guardians: GuardianDraft[],
  health: HealthValues | null,
  options: { draft: boolean; allowOverCapacity: boolean },
) {
  return {
    ...personal(values),
    ...(values.admission_number.trim() ? { admission_number: values.admission_number.trim() } : {}),
    ...(values.admission_date ? { admission_date: values.admission_date } : {}),
    school_class: values.school_class,
    allow_over_capacity: options.allowOverCapacity,
    guardians: guardians.map(guardianInput),
    ...(health && hasHealth(health) ? { health: healthInput(health) } : {}),
    draft: options.draft,
  };
}

/** PATCH students/<id>/: only what changed (health only when the form shows it). */
export function updateInput(
  values: StudentValues,
  base: StudentValues,
  health: HealthValues | null,
  baseHealth: HealthValues | null,
  allowOverCapacity: boolean,
) {
  const now: Record<string, string> = {
    ...personal(values),
    admission_number: values.admission_number.trim(),
    admission_date: values.admission_date,
    school_class: values.school_class,
  };
  const before: Record<string, string> = {
    ...personal(base),
    admission_number: base.admission_number.trim(),
    admission_date: base.admission_date,
    school_class: base.school_class,
  };
  const changes: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(now)) {
    if (value !== before[field]) changes[field] = value;
  }
  if ("school_class" in changes) changes.allow_over_capacity = allowOverCapacity;
  if (
    health &&
    baseHealth &&
    JSON.stringify(healthInput(health)) !== JSON.stringify(healthInput(baseHealth))
  ) {
    changes.health = healthInput(health);
  }
  return changes;
}

/**
 * The API's field errors, as the form names them: "guardians.0.new.phone" becomes
 * "guardians.0.phone", "guardians.0.guardian" becomes "guardians.0.existing".
 */
export function errorsFromApi(
  fieldErrors: Readonly<Record<string, readonly string[]>>,
): FormErrors {
  const errors: FormErrors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const message = messages[0];
    if (!message) continue;
    const name = key
      .replace(/^guardians\.(\d+)\.new\./, "guardians.$1.")
      .replace(/^guardians\.(\d+)\.guardian$/, "guardians.$1.existing")
      .replace(/^guardians\.(\d+)\.non_field_errors$/, "guardians.$1.existing");
    errors[name] = message;
  }
  return errors;
}

// --- leaving -----------------------------------------------------------------------------------

export interface LeaveValues {
  reason: string;
  last_day: string;
  new_school: string;
  note: string;
}

export function validateLeave(values: LeaveValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.reason) errors.reason = "Choose the reason.";
  if (!values.last_day) errors.last_day = "Enter their last day.";
  if (values.reason === "transfer" && !values.new_school.trim()) {
    errors.new_school = "Which school are they going to?";
  }
  return errors;
}
