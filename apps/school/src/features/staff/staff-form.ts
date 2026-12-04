import { isGhanaPhone } from "@/lib/phone";

/** Add staff (05/05), its edit mode, and the staff list's filters (05/04). */

export const TITLES = ["Mr.", "Mrs.", "Ms.", "Miss", "Dr.", "Rev.", "Prof."] as const;

export const CONTRACTS = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Fixed-term contract" },
  { value: "national_service", label: "National service" },
  { value: "volunteer", label: "Volunteer" },
] as const;

export const STAFF_TABS = [
  { key: "all", label: "All staff", count: "staff" },
  { key: "teaching", label: "Teaching", count: "teaching" },
  { key: "non_teaching", label: "Non-teaching", count: "non_teaching" },
  { key: "invitations", label: "Invitations", count: "invitations" },
  { key: "former", label: "Former staff", count: "former" },
] as const;

export type StaffTab = (typeof STAFF_TABS)[number]["key"];

export interface StaffFilters {
  tab: StaffTab;
  q: string;
  department: string;
  role: string;
  page: number;
}

export function staffFiltersFrom(params: URLSearchParams): StaffFilters {
  const page = Number(params.get("page"));
  const tab = params.get("tab");
  return {
    tab: STAFF_TABS.find((item) => item.key === tab)?.key ?? "all",
    q: params.get("q") ?? "",
    department: params.get("department") ?? "",
    role: params.get("role") ?? "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function staffSearch(filters: StaffFilters): string {
  const params = new URLSearchParams();
  if (filters.tab !== "all") params.set("tab", filters.tab);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.department) params.set("department", filters.department);
  if (filters.role) params.set("role", filters.role);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function staffQuery(filters: StaffFilters) {
  return {
    tab: filters.tab,
    q: filters.q.trim() || undefined,
    department: filters.department || undefined,
    role: filters.role || undefined,
  };
}

/** The status a row shows: someone invited but not yet signed in reads "Invited". */
export function rowStatus(row: {
  status: string;
  status_label: string;
  account: { status: string } | null;
}): { label: string; tone: "success" | "warning" | "info" | "neutral" } {
  if (row.status === "former")
    return { label: row.status_label || "Former staff", tone: "neutral" };
  if (row.status === "on_leave") return { label: row.status_label || "On leave", tone: "warning" };
  if (row.account?.status === "invited") return { label: "Invited", tone: "info" };
  return { label: row.status_label || "Active", tone: "success" };
}

export interface StaffValues {
  title: string;
  first_name: string;
  last_name: string;
  gender: string;
  phone: string;
  email: string;
  date_of_birth: string;
  ghana_card_number: string;
  ssnit_number: string;
  staff_id: string;
  staff_type: string;
  department: string;
  position: string;
  date_joined: string;
  contract: string;
  qualification: string;
}

export interface AccessValues {
  role: string;
  send_email: boolean;
  send_sms: boolean;
  require_two_step: boolean;
}

export interface TeachingRow {
  subject: string;
  classes: string[];
}

export type FormErrors = Record<string, string>;

export function emptyStaff(today: string): StaffValues {
  return {
    title: "",
    first_name: "",
    last_name: "",
    gender: "",
    phone: "",
    email: "",
    date_of_birth: "",
    ghana_card_number: "",
    ssnit_number: "",
    staff_id: "",
    staff_type: "teaching",
    department: "",
    position: "",
    date_joined: today,
    contract: "full_time",
    qualification: "",
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GHANA_CARD = /^GHA-?\d{9}-?\d$/i;
const SSNIT = /^[A-Za-z]\d{12}$/;

/**
 * The API's checks. A masked Ghana Card or SSNIT number (shown to readers who can't edit
 * staff) is never sent back, so it isn't checked.
 */
export function validateStaff(values: StaffValues, options: { invite: boolean }): FormErrors {
  const errors: FormErrors = {};
  if (!values.first_name.trim()) errors.first_name = "Enter the first name.";
  if (!values.last_name.trim()) errors.last_name = "Enter the last name.";
  if (!values.phone.trim()) errors.phone = "Enter a phone number.";
  else if (!isGhanaPhone(values.phone)) errors.phone = "Enter a Ghana number, like 020 815 3341.";
  const email = values.email.trim();
  if (email && !EMAIL.test(email)) errors.email = "Enter an email address like name@school.edu.gh.";
  if (options.invite && !email && !values.phone.trim()) {
    errors.email = "An invitation needs an email address or a phone number.";
  }
  const card = values.ghana_card_number.trim();
  if (card && !card.includes("•") && !GHANA_CARD.test(card)) {
    errors.ghana_card_number = "A Ghana Card number looks like GHA-123456789-0.";
  }
  const ssnit = values.ssnit_number.trim();
  if (ssnit && !ssnit.includes("•") && !SSNIT.test(ssnit)) {
    errors.ssnit_number = "An SSNIT number is a letter and 12 digits.";
  }
  return errors;
}

function fields(values: StaffValues) {
  return {
    title: values.title,
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    gender: values.gender,
    phone: values.phone.trim(),
    email: values.email.trim().toLowerCase(),
    date_of_birth: values.date_of_birth || null,
    ghana_card_number: values.ghana_card_number.trim().toUpperCase(),
    ssnit_number: values.ssnit_number.trim().toUpperCase(),
    staff_type: values.staff_type,
    department: values.department || null,
    position: values.position.trim(),
    date_joined: values.date_joined || null,
    contract: values.contract,
    qualification: values.qualification.trim(),
  };
}

function teachingInput(teaching: TeachingRow[]) {
  return teaching
    .filter((row) => row.subject && row.classes.length > 0)
    .map((row) => ({ subject: row.subject, classes: row.classes }));
}

/** POST staff/. No role means no sign-in account (and no invitation). */
export function addStaffInput(
  values: StaffValues,
  access: AccessValues,
  classTeacherOf: string,
  teaching: TeachingRow[],
) {
  const body: Record<string, unknown> = {
    ...fields(values),
    ...(values.staff_id.trim() ? { staff_id: values.staff_id.trim().toUpperCase() } : {}),
    teaching: teachingInput(teaching),
  };
  if (access.role) {
    body.role = access.role;
    body.send_email = access.send_email;
    body.send_sms = access.send_sms;
    body.require_two_step = access.require_two_step;
    body.class_teacher_of = classTeacherOf ? [classTeacherOf] : [];
  }
  return body;
}

/** PATCH staff/<id>/: what changed; masked ID numbers are left out. */
export function updateStaffInput(
  values: StaffValues,
  base: StaffValues,
  classTeacherOf: string | null,
  baseClassTeacherOf: string,
  teaching: TeachingRow[],
) {
  const now: Record<string, unknown> = fields(values);
  const before: Record<string, unknown> = fields(base);
  const changes: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(now)) {
    if (value === before[field]) continue;
    if ((field === "ghana_card_number" || field === "ssnit_number") && String(value).includes("•"))
      continue;
    changes[field] = value;
  }
  if (classTeacherOf !== null && classTeacherOf !== baseClassTeacherOf) {
    changes.class_teacher_of = classTeacherOf ? [classTeacherOf] : [];
  }
  const rows = teachingInput(teaching);
  if (rows.length > 0) changes.teaching = rows;
  return changes;
}

/** Classes a subject can be taught in: those at the subject's grade levels. */
export function classesForSubject<T extends { level: string }>(
  classes: T[],
  levels: { name: string }[],
): T[] {
  if (levels.length === 0) return classes;
  const names = new Set(levels.map((level) => level.name));
  return classes.filter((option) => names.has(option.level));
}
