/**
 * Product modules — shared by the marketing site, the join form and (later) the app's
 * module settings. Core modules are always on; optional modules can be switched on or off
 * at any time without losing data.
 * TODO(copy): confirm the module descriptions with the product team.
 */

export type ModuleKind = "core" | "optional";

export interface ProductModule {
  id: string;
  name: string;
  description: string;
  kind: ModuleKind;
}

export const coreModules: readonly ProductModule[] = [
  {
    id: "students",
    kind: "core",
    name: "Students & enrollment",
    description: "Admissions, class placement, promotions and a complete record for every student.",
  },
  {
    id: "staff",
    kind: "core",
    name: "Staff",
    description: "Staff profiles, roles and teaching assignments in one place.",
  },
  {
    id: "guardians",
    kind: "core",
    name: "Parents & guardians",
    description: "Link guardians to their children and keep contact details up to date.",
  },
  {
    id: "classes",
    kind: "core",
    name: "Classes & subjects",
    description: "Set up classes, streams and subjects for every level from KG to SHS.",
  },
  {
    id: "timetable",
    kind: "core",
    name: "Timetable",
    description: "Build class and teacher timetables without clashes.",
  },
  {
    id: "attendance",
    kind: "core",
    name: "Attendance",
    description: "Take the register on a phone in seconds; parents are told about absences.",
  },
  {
    id: "exams",
    kind: "core",
    name: "Exams & grading",
    description: "Enter class and exam scores once — grades and positions are worked out for you.",
  },
  {
    id: "report-cards",
    kind: "core",
    name: "Report cards",
    description: "Produce GES-style terminal reports to print or share in minutes.",
  },
  {
    id: "announcements",
    kind: "core",
    name: "Announcements",
    description: "Share notices with the whole school, a class or a group of parents.",
  },
  {
    id: "notifications",
    kind: "core",
    name: "Notifications",
    description: "Automatic SMS, email and app alerts for the things that matter.",
  },
  {
    id: "roles",
    kind: "core",
    name: "Roles & permissions",
    description: "Decide exactly who can see and change what.",
  },
  {
    id: "dashboards",
    kind: "core",
    name: "Dashboards",
    description: "Attendance, fees and results at a glance, tailored to each role.",
  },
];

export const optionalModules: readonly ProductModule[] = [
  {
    id: "fees",
    kind: "optional",
    name: "Fees & payments",
    description: "Invoices, Mobile Money and card payments, instant receipts and arrears tracking.",
  },
  {
    id: "library",
    kind: "optional",
    name: "Library",
    description: "Catalogue books, issue and return them, and follow up overdue items.",
  },
  {
    id: "transport",
    kind: "optional",
    name: "Transport",
    description: "Routes, buses, drivers and which students ride where.",
  },
  {
    id: "hostel",
    kind: "optional",
    name: "Hostel / boarding",
    description: "Houses, rooms, beds and exeats for boarding students.",
  },
  {
    id: "inventory",
    kind: "optional",
    name: "Inventory & assets",
    description: "Track school property and stock, and who is holding what.",
  },
  {
    id: "discipline",
    kind: "optional",
    name: "Discipline",
    description: "Record incidents and follow-ups, and keep parents informed.",
  },
  {
    id: "health",
    kind: "optional",
    name: "Health records",
    description: "Allergies, conditions, sick-bay visits and emergency contacts.",
  },
  {
    id: "documents",
    kind: "optional",
    name: "Documents",
    description: "Store admission forms, certificates and policies securely.",
  },
  {
    id: "messaging",
    kind: "optional",
    name: "Messaging & chat",
    description: "Private conversations between teachers and parents.",
  },
  {
    id: "multi-campus",
    kind: "optional",
    name: "Multi-campus",
    description: "Run several campuses under one school account.",
  },
];
