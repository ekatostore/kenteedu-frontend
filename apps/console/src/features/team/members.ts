import { dayMonth, daysAgo } from "@/lib/format";

import type { Member } from "./api";

export const SUPER_ADMIN = "super_admin";

export function roleTone(role: string): "brand" | "neutral" {
  return role === SUPER_ADMIN ? "brand" : "neutral";
}

export function lastActive(value: string | null, now: Date = new Date()): string {
  if (!value) return "Never";
  const date = new Date(value);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  const days = daysAgo(date, now);
  if (days <= 0) {
    if (minutes < 2) return "Now";
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    return hours === 1 ? "1 hr" : `${hours} hrs`;
  }
  if (days === 1) return "Yesterday";
  const year = date.getFullYear() === now.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${dayMonth(date)}${year}`;
}

export type RowAction = "change-role" | "reset-two-step" | "unlock" | "deactivate" | "reactivate";

export function rowActions(member: Member, selfId: string, members: Member[]): RowAction[] {
  if (member.id === selfId) return [];
  if (!member.is_active) return ["reactivate"];
  const activeSuperAdmins = members.filter(
    (other) => other.is_active && other.role === SUPER_ADMIN,
  ).length;
  const lastSuperAdmin = member.role === SUPER_ADMIN && activeSuperAdmins <= 1;
  const actions: RowAction[] = [];
  if (!lastSuperAdmin) actions.push("change-role");
  actions.push("reset-two-step");
  if (member.locked) actions.push("unlock");
  if (!lastSuperAdmin) actions.push("deactivate");
  return actions;
}

export interface InviteValues {
  full_name: string;
  email: string;
  role: string;
}

export type InviteErrors = Partial<Record<keyof InviteValues, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

export function validateInvite(values: InviteValues, members: Member[]): InviteErrors {
  const errors: InviteErrors = {};
  if (values.full_name.trim().length < 2) errors.full_name = "Enter their full name.";
  const email = values.email.trim().toLowerCase();
  if (!email) errors.email = "Enter their work email.";
  else if (!isEmail(email)) errors.email = "Enter an email address like name@kenteedu.com.";
  else if (members.some((member) => member.email.toLowerCase() === email)) {
    errors.email = "This person is already on the team.";
  }
  if (!values.role) errors.role = "Choose a role.";
  return errors;
}
