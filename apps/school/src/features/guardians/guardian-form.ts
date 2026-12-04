import { count } from "@/lib/format";
import { isGhanaPhone } from "@/lib/phone";

import type { InviteResult } from "./api";

/** Add parent / guardian (05/11), editing one, and the list's filters (05/06). */

export interface GuardianFilters {
  q: string;
  portal: "" | "active" | "invited" | "none";
  page: number;
}

export const PORTAL_FILTERS = [
  { value: "active", label: "Using the portal" },
  { value: "invited", label: "Invited" },
  { value: "none", label: "No portal" },
] as const;

export function guardianFiltersFrom(params: URLSearchParams): GuardianFilters {
  const page = Number(params.get("page"));
  const portal = params.get("portal");
  return {
    q: params.get("q") ?? "",
    portal: PORTAL_FILTERS.find((item) => item.value === portal)?.value ?? "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function guardianSearch(filters: GuardianFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.portal) params.set("portal", filters.portal);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function guardianQuery(filters: GuardianFilters) {
  return { q: filters.q.trim() || undefined, portal: filters.portal || undefined };
}

export const PORTAL_TONE: Record<string, "success" | "info" | "neutral"> = {
  active: "success",
  invited: "info",
  none: "neutral",
};

export interface GuardianValues {
  full_name: string;
  phone: string;
  email: string;
  occupation: string;
  address: string;
}

export type FormErrors = Record<string, string>;

export const emptyGuardianValues = (): GuardianValues => ({
  full_name: "",
  phone: "",
  email: "",
  occupation: "",
  address: "",
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateGuardian(values: GuardianValues): FormErrors {
  const errors: FormErrors = {};
  if (values.full_name.trim().length < 2) errors.full_name = "Enter their full name.";
  if (!values.phone.trim()) errors.phone = "A phone number is needed for SMS and the portal.";
  else if (!isGhanaPhone(values.phone)) errors.phone = "Enter a Ghana number, like 024 778 1024.";
  if (values.email.trim() && !EMAIL.test(values.email.trim())) {
    errors.email = "Enter an email address like name@example.com.";
  }
  return errors;
}

export function guardianFields(values: GuardianValues) {
  return {
    full_name: values.full_name.trim().replace(/\s+/g, " "),
    phone: values.phone.trim(),
    email: values.email.trim().toLowerCase(),
    occupation: values.occupation.trim(),
    address: values.address.trim(),
  };
}

/** PATCH guardians/<id>/: only what changed. */
export function guardianChanges(
  values: GuardianValues,
  base: GuardianValues,
): Record<string, string> {
  const now = guardianFields(values);
  const before = guardianFields(base);
  const changes: Record<string, string> = {};
  for (const [field, value] of Object.entries(now)) {
    if (value !== before[field as keyof typeof before]) changes[field] = value;
  }
  return changes;
}

export interface LinkOptions {
  relationship: string;
  is_primary: boolean;
  can_pick_up: boolean;
  receives_invoices: boolean;
}

/**
 * The link options as the API takes them. Unticked "primary" is left out rather than sent as
 * false, so a student's first guardian still becomes their primary contact.
 */
export function linkOptionsInput(options: LinkOptions) {
  const { is_primary, ...rest } = options;
  return is_primary ? options : rest;
}

/** POST guardians/: the guardian, the children, one set of link options for all. */
export function addGuardianInput(
  values: GuardianValues,
  students: string[],
  options: LinkOptions,
  invite: boolean,
) {
  return {
    new: guardianFields(values),
    students,
    ...linkOptionsInput(options),
    invite_to_portal: invite,
  };
}

/** "Invited 3 guardians." plus why any were skipped. */
export function inviteMessage(
  result: InviteResult,
  names: Map<string, string>,
): { tone: "success" | "warning"; text: string } {
  const failed = result.results.filter((item) => !item.ok);
  const sent =
    result.invited === 1 ? "Invited 1 guardian." : `Invited ${count(result.invited)} guardians.`;
  if (failed.length === 0) return { tone: "success", text: sent };
  const reasons = failed
    .slice(0, 3)
    .map(
      (item) => `${names.get(item.id) ?? "One guardian"}: ${item.error || "couldn’t be invited"}`,
    )
    .join(" ");
  const more = failed.length > 3 ? ` And ${count(failed.length - 3)} more.` : "";
  return { tone: "warning", text: `${result.invited > 0 ? `${sent} ` : ""}${reasons}${more}` };
}
