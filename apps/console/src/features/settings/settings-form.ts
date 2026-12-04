import type { FieldErrors } from "@repo/api";

import { isGhanaPhone } from "@/lib/phone";

import type { PlatformSettings, SettingsChanges } from "./api";

/**
 * Who may use "Sign in as support", as one choice on 02/18. The API keeps it as two
 * switches: does the school admin have to allow it, and is it for the Super Admin only.
 */
export const SUPPORT_SIGN_IN = [
  {
    value: "approval",
    label: "Requires school admin approval",
    approval: true,
    superAdminOnly: false,
  },
  {
    value: "approval_super_admin",
    label: "School admin approval, Super Admin only",
    approval: true,
    superAdminOnly: true,
  },
  {
    value: "super_admin",
    label: "Super Admin only, without approval",
    approval: false,
    superAdminOnly: true,
  },
  {
    value: "anyone",
    label: "Any support staff, without approval (not recommended)",
    approval: false,
    superAdminOnly: false,
  },
] as const;

export type SupportSignIn = (typeof SUPPORT_SIGN_IN)[number]["value"];

export function supportSignIn(approval: boolean, superAdminOnly: boolean): SupportSignIn {
  return (
    SUPPORT_SIGN_IN.find(
      (option) => option.approval === approval && option.superAdminOnly === superAdminOnly,
    )?.value ?? "approval"
  );
}

/** The API's range for "Lock accounts after N failed sign-ins". */
export const LOCKOUT_CHOICES = [3, 4, 5, 6, 7, 8, 9, 10] as const;
export const MAX_ALERT_EMAILS = 20;

export interface SettingsForm {
  company_name: string;
  company_tin: string;
  support_phone: string;
  support_email: string;
  /** Typed as text: one address per line, or separated by commas. */
  onboarding_alert_emails: string;
  custom_domains_enabled: boolean;
  support_sign_in: SupportSignIn;
  require_two_step_for_school_admins: boolean;
  lockout_threshold: number;
}

export type SettingsErrors = Partial<Record<keyof SettingsForm, string>>;

export function settingsForm(settings: PlatformSettings): SettingsForm {
  return {
    company_name: settings.company_name,
    company_tin: settings.company_tin,
    support_phone: settings.support_phone,
    support_email: settings.support_email,
    onboarding_alert_emails: settings.onboarding_alert_emails.join("\n"),
    custom_domains_enabled: settings.custom_domains_enabled,
    support_sign_in: supportSignIn(
      settings.support_sign_in_requires_school_approval,
      settings.support_sign_in_super_admin_only,
    ),
    require_two_step_for_school_admins: settings.require_two_step_for_school_admins,
    lockout_threshold: settings.lockout_threshold,
  };
}

/** Addresses from the text box: split on commas, semicolons and spaces, lower-cased, no repeats. */
export function parseEmails(value: string): string[] {
  const found: string[] = [];
  for (const part of value.split(/[\s,;]+/)) {
    const email = part.trim().toLowerCase();
    if (email && !found.includes(email)) found.push(email);
  }
  return found;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSettings(form: SettingsForm): SettingsErrors {
  const errors: SettingsErrors = {};
  if (!form.company_name.trim()) {
    errors.company_name = "Enter the company name. It goes on every invoice and email.";
  }
  if (form.company_tin.trim().length > 30) errors.company_tin = "Use 30 characters or fewer.";
  if (form.support_phone.trim() && !isGhanaPhone(form.support_phone)) {
    errors.support_phone = "Enter a Ghana number, like 030 200 0000 or 024 000 0000.";
  }
  if (form.support_email.trim() && !EMAIL.test(form.support_email.trim())) {
    errors.support_email = "Enter an email address like support@kenteedu.com.";
  }
  const alerts = parseEmails(form.onboarding_alert_emails);
  const bad = alerts.filter((email) => !EMAIL.test(email));
  if (bad.length > 0) {
    errors.onboarding_alert_emails = `${bad.join(", ")} ${bad.length === 1 ? "isn’t an email address" : "aren’t email addresses"}.`;
  } else if (alerts.length > MAX_ALERT_EMAILS) {
    errors.onboarding_alert_emails = `Use ${MAX_ALERT_EMAILS} addresses or fewer.`;
  }
  return errors;
}

/** Only what changed, so the audit log says exactly what was changed. */
export function settingsChanges(form: SettingsForm, base: PlatformSettings): SettingsChanges {
  const changes: SettingsChanges = {};
  const trimmed = {
    company_name: form.company_name.trim(),
    company_tin: form.company_tin.trim(),
    support_phone: form.support_phone.trim(),
    support_email: form.support_email.trim().toLowerCase(),
  };
  for (const field of Object.keys(trimmed) as (keyof typeof trimmed)[]) {
    if (trimmed[field] !== base[field]) changes[field] = trimmed[field];
  }
  const alerts = parseEmails(form.onboarding_alert_emails);
  if (alerts.join("\n") !== base.onboarding_alert_emails.join("\n")) {
    changes.onboarding_alert_emails = alerts;
  }
  if (form.custom_domains_enabled !== base.custom_domains_enabled) {
    changes.custom_domains_enabled = form.custom_domains_enabled;
  }
  const support = SUPPORT_SIGN_IN.find((option) => option.value === form.support_sign_in);
  if (support && support.approval !== base.support_sign_in_requires_school_approval) {
    changes.support_sign_in_requires_school_approval = support.approval;
  }
  if (support && support.superAdminOnly !== base.support_sign_in_super_admin_only) {
    changes.support_sign_in_super_admin_only = support.superAdminOnly;
  }
  if (form.require_two_step_for_school_admins !== base.require_two_step_for_school_admins) {
    changes.require_two_step_for_school_admins = form.require_two_step_for_school_admins;
  }
  if (form.lockout_threshold !== base.lockout_threshold) {
    changes.lockout_threshold = form.lockout_threshold;
  }
  return changes;
}

/** The API's field errors keyed to this form (the two support switches share one control). */
export function settingsErrorsFromApi(fieldErrors: FieldErrors): SettingsErrors {
  const errors: SettingsErrors = {};
  for (const field of [
    "company_name",
    "company_tin",
    "support_phone",
    "support_email",
    "custom_domains_enabled",
    "require_two_step_for_school_admins",
    "lockout_threshold",
  ] as const) {
    const message = fieldErrors[field]?.[0];
    if (message) errors[field] = message;
  }
  // A list's errors may come keyed by position ("onboarding_alert_emails.2").
  const alert = Object.entries(fieldErrors).find(([key]) =>
    key.startsWith("onboarding_alert_emails"),
  )?.[1]?.[0];
  if (alert) errors.onboarding_alert_emails = alert;
  const support =
    fieldErrors.support_sign_in_requires_school_approval?.[0] ??
    fieldErrors.support_sign_in_super_admin_only?.[0];
  if (support) errors.support_sign_in = support;
  return errors;
}
