import type { Account } from "@/features/auth/schemas";
import { internationalGhana, isGhanaPhone } from "@/lib/phone";

import type { ProfileChanges } from "./api";

export interface ProfileForm {
  full_name: string;
  display_title: string;
  email: string;
  phone: string;
  current_password: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileForm, string>>;

type ProfileFacts = Pick<
  Account,
  "full_name" | "display_title" | "email" | "phone" | "phone_display"
>;

export function profileForm(account: ProfileFacts): ProfileForm {
  return {
    full_name: account.full_name,
    display_title: account.display_title,
    email: account.email,
    phone: account.phone_display || account.phone,
    current_password: "",
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function samePhone(a: string, b: string): boolean {
  if (!a.trim() && !b.trim()) return true;
  return (internationalGhana(a) ?? a.trim()) === (internationalGhana(b) ?? b.trim());
}

/** Email and phone changes need the current password (backend security.update_profile). */
export function contactChanged(form: ProfileForm, account: ProfileFacts): boolean {
  return (
    form.email.trim().toLowerCase() !== account.email.toLowerCase() ||
    !samePhone(form.phone, account.phone)
  );
}

export function validateProfile(form: ProfileForm, account: ProfileFacts): ProfileErrors {
  const errors: ProfileErrors = {};
  if (form.full_name.trim().length < 2) errors.full_name = "Enter your full name.";
  if (form.display_title.trim().length > 60) errors.display_title = "Use 60 characters or fewer.";
  const email = form.email.trim();
  if (email && !EMAIL.test(email)) errors.email = "Enter an email address like you@school.edu.gh.";
  const phone = form.phone.trim();
  if (phone && !isGhanaPhone(phone))
    errors.phone = "Enter a Ghana phone number, like 024 000 0000.";
  if (!email && !phone) errors.email = "Keep an email address or a phone number.";
  if (contactChanged(form, account) && !form.current_password) {
    errors.current_password = "Enter your current password to change your email or phone.";
  }
  return errors;
}

/** Only what changed, with the current password when the email or phone did. */
export function profileChanges(form: ProfileForm, account: ProfileFacts): ProfileChanges {
  const changes: ProfileChanges = {};
  if (form.full_name.trim() !== account.full_name) changes.full_name = form.full_name.trim();
  if (form.display_title.trim() !== account.display_title) {
    changes.display_title = form.display_title.trim();
  }
  if (form.email.trim().toLowerCase() !== account.email.toLowerCase()) {
    changes.email = form.email.trim().toLowerCase();
  }
  if (!samePhone(form.phone, account.phone)) changes.phone = form.phone.trim();
  if (changes.email !== undefined || changes.phone !== undefined) {
    changes.current_password = form.current_password;
  }
  return changes;
}

/** "Last changed 3 months ago." */
export function changedText(value: string | null, now: Date = new Date()): string {
  if (!value) return "You haven’t changed it since your account was made.";
  const days = Math.floor((now.getTime() - new Date(value).getTime()) / 86_400_000);
  if (days < 1) return "Last changed today.";
  if (days < 30) return `Last changed ${days} day${days === 1 ? "" : "s"} ago.`;
  const months = Math.floor(days / 30);
  if (months < 12) return `Last changed ${months} month${months === 1 ? "" : "s"} ago.`;
  const years = Math.floor(months / 12);
  return `Last changed ${years} year${years === 1 ? "" : "s"} ago.`;
}
