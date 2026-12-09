import type { Account } from "./schemas";

export type Action = "view" | "create" | "edit" | "delete" | "export";

export const OPTIONAL_MODULE: Readonly<Record<string, string>> = {
  messages: "messaging",
  fees: "fees",
  library: "library",
  transport: "transport",
  hostel: "hostel",
  inventory: "inventory",
  health: "health",
  discipline: "discipline",
  documents: "documents",
};

export const MODULE_LABELS: Readonly<Record<string, string>> = {
  students: "Students",
  staff: "Staff",
  guardians: "Parents & guardians",
  classes: "Classes",
  subjects: "Subjects",
  timetable: "Timetable",
  attendance: "Attendance",
  exams: "Exams & grading",
  report_cards: "Report cards",
  lesson_notes: "Lesson notes",
  announcements: "Announcements",
  messages: "Messages",
  newsletters: "Newsletters",
  fees: "Fees & payments",
  library: "Library",
  transport: "Transport",
  hostel: "Hostel",
  inventory: "Inventory",
  health: "Health records",
  discipline: "Discipline",
  documents: "Documents",
  academic_setup: "Academic setup",
  users: "Users",
  roles: "Roles & permissions",
  settings: "Settings",
  audit_log: "Audit log",
};

type AccessFacts = Pick<Account, "permissions" | "enabled_modules">;

export function can(account: AccessFacts, module: string, action: Action = "view"): boolean {
  return account.permissions[module]?.includes(action) ?? false;
}

export function moduleOn(account: AccessFacts, module: string): boolean {
  const optional = OPTIONAL_MODULE[module];
  return optional === undefined || account.enabled_modules.includes(optional);
}

export type Access = "allowed" | "module_off" | "denied";

export function access(account: AccessFacts, module: string, action: Action = "view"): Access {
  if (!moduleOn(account, module)) return "module_off";
  return can(account, module, action) ? "allowed" : "denied";
}
