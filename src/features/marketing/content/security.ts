import {
  Archive,
  Database,
  FileDown,
  Globe,
  History,
  KeyRound,
  LockKeyhole,
  ScanEye,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";

import { env } from "@/config/env";

export interface SecurityItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

/**
 * Security page copy.
 * TODO(copy): every technical claim here must be confirmed with the engineering team before
 * launch (encryption at rest, backup retention, export formats, sign-out rules).
 */
export const isolation: readonly SecurityItem[] = [
  {
    icon: Database,
    title: "A database of its own",
    body: "When we create your school, it gets its own database. Your records are never stored alongside another school’s.",
  },
  {
    icon: Globe,
    title: "Your own sign-in address",
    body: `Staff, parents and students sign in at your school’s own address, such as yourschool.${env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN}.`,
  },
  {
    icon: History,
    title: "Backed up every day",
    body: "Each school’s database is backed up daily, and can be restored to any day in the last 30.",
  },
];

export const safeguards: readonly SecurityItem[] = [
  {
    icon: LockKeyhole,
    title: "Encrypted in transit and at rest",
    body: "Every page and app screen is served over HTTPS, and stored data is encrypted.",
  },
  {
    icon: UserRoundCheck,
    title: "Role-based access",
    body: "Teachers see their own classes, parents see only their own children, and admins decide who can do what.",
  },
  {
    icon: ScanEye,
    title: "Full audit trail",
    body: "Changes to marks, fees and student records are logged with who made them and when.",
  },
  {
    icon: KeyRound,
    title: "Secure sign-in",
    body: "Strong passwords, one-time SMS codes, and sign-in alerts when an account is used on a new device.",
  },
  {
    icon: Archive,
    title: "Nothing deleted by surprise",
    body: "If a subscription lapses, your school becomes read-only after the grace period. Records are kept, not deleted.",
  },
  {
    icon: FileDown,
    title: "Export any time",
    body: "Download your students, staff, results and payments to Excel whenever you need them.",
  },
];

export const dataOwnership = [
  "Your school owns its data — we only use it to run the service for you.",
  "We never sell your data or share it with advertisers.",
  "If you leave, we give you a full export first, then delete your database.",
] as const;
