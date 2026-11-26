import {
  Blocks,
  FileText,
  History,
  LockKeyhole,
  MessageCircle,
  ScanEye,
  Smartphone,
  UserRoundCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/** Home page copy, taken from the approved design. TODO(copy): final review before launch. */

export const heroHighlights = [
  "GES grading built in",
  "Mobile Money payments",
  "Set up for you by our team",
] as const;

export interface Benefit {
  icon: LucideIcon;
  title: string;
  body: string;
}

export const benefits: readonly Benefit[] = [
  {
    icon: LockKeyhole,
    title: "Your own private database",
    body: "Every school gets a separate, encrypted database with daily backups. Your records are never mixed with another school’s.",
  },
  {
    icon: Blocks,
    title: "Only the modules you need",
    body: "Start with the essentials and switch on fees, library, transport, hostel and more whenever you are ready.",
  },
  {
    icon: MessageCircle,
    title: "Parents always in the loop",
    body: "Attendance alerts, results and announcements reach parents by app, SMS and email automatically.",
  },
  {
    // TODO(copy): confirm supported providers (MTN MoMo, Telecel Cash, AT Money, cards).
    icon: Wallet,
    title: "Collect fees with Mobile Money",
    body: "Send invoices, accept MTN, Telecel and card payments, and issue receipts instantly — no more queues at the bursar.",
  },
  {
    icon: FileText,
    title: "Report cards in minutes",
    body: "Teachers enter scores once. Positions, grades and printable GES-style report cards are produced for you.",
  },
  {
    icon: Smartphone,
    title: "Works on any phone",
    body: "Teachers can take attendance on a phone, and parents don’t need a laptop. Everything adapts to small screens.",
  },
];

export type RoleTone = "brand" | "accent" | "ink" | "cream";

export interface Role {
  title: string;
  tone: RoleTone;
  points: readonly string[];
}

export const roles: readonly Role[] = [
  {
    title: "Head teachers & admins",
    tone: "brand",
    points: [
      "See attendance, fees and results at a glance",
      "Admit students and manage staff",
      "Control who can see what",
    ],
  },
  {
    title: "Teachers",
    tone: "accent",
    points: [
      "Take attendance on a phone in seconds",
      "Enter scores once — grades are calculated",
      "Message parents directly",
    ],
  },
  {
    title: "Parents",
    tone: "ink",
    points: [
      "Know when your child arrives at school",
      "See results and download report cards",
      "Pay fees with Mobile Money",
    ],
  },
  {
    title: "Students",
    tone: "cream",
    points: [
      "Today’s timetable and upcoming exams",
      "Results and library books",
      "School notices in one place",
    ],
  },
];

export interface OnboardingStep {
  title: string;
  body: string;
}

export const onboardingSteps: readonly OnboardingStep[] = [
  {
    title: "Request to join",
    body: "Fill in a short form about your school. It takes about three minutes.",
  },
  {
    title: "We call you",
    body: "Our onboarding team contacts you within one working day and shows you a demo.",
  },
  {
    title: "We create your school",
    body: "We set up your school account and its own secure database, then invite your admin.",
  },
  {
    title: "You go live",
    body: "Your admin finishes a 10-minute setup: classes, modules and staff. Then you’re ready.",
  },
];

export interface SecurityPoint {
  icon: LucideIcon;
  title: string;
  body: string;
}

export const securityPoints: readonly SecurityPoint[] = [
  { icon: LockKeyhole, title: "Separate database", body: "Each school is fully isolated." },
  { icon: History, title: "Daily backups", body: "Restore to any day in the last 30." },
  { icon: ScanEye, title: "Full audit trail", body: "See who changed what, and when." },
  {
    icon: UserRoundCheck,
    title: "Role-based access",
    body: "Teachers only see their own classes.",
  },
];
