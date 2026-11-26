import {
  BadgeCheck,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  MessageSquareText,
  Smartphone,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * "See it in action" — one tab per role. The screens are illustrations built in code (sharp at
 * any size, no image downloads); pupils, schools and figures in them are made up.
 * TODO(copy): final review; swap in real screens later if preferred.
 */

export type TourId = "head" | "teacher" | "accounts" | "parent";

export interface TourStop {
  id: TourId;
  /** Tab label. */
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
  points: readonly string[];
  /** What the illustration shows, for screen readers. */
  screenDescription: string;
  /** Floating card on the stage: one moment from this role's day. Decorative. */
  highlight: { icon: LucideIcon; title: string; detail: string };
  /** Mock-up shape, which decides how the stage is laid out. */
  device: "browser" | "phone";
}

export const tourStops: readonly TourStop[] = [
  {
    id: "head",
    label: "Head teacher",
    icon: LayoutDashboard,
    title: "The whole school at a glance.",
    description:
      "Attendance, fees and report-card progress for every class, the moment you sign in.",
    points: [
      "Today’s attendance, class by class",
      "Fees collected against the term’s target",
      "Which classes still need to finish report cards",
    ],
    screenDescription:
      "Example head teacher dashboard: 94% attendance today, GH₵ 182,450 of GH₵ 240,000 fees collected, and report cards ready for 12 of 14 classes.",
    highlight: { icon: TrendingUp, title: "Attendance up 2%", detail: "Compared with last week" },
    device: "browser",
  },
  {
    id: "teacher",
    label: "Teacher",
    icon: ClipboardCheck,
    title: "Take the register in under a minute.",
    description:
      "Everyone starts as present — tap the few who are absent and save. Parents of absent pupils are told by SMS.",
    points: [
      "Works on the teacher’s own phone",
      "Enter class and exam scores the same way",
      "Grades and positions are worked out for you",
    ],
    screenDescription:
      "Example register for JHS 1A on a phone: 31 pupils present and 2 absent, with a Save register button.",
    highlight: {
      icon: MessageSquareText,
      title: "SMS sent to 2 parents",
      detail: "Esi and Yaw were marked absent",
    },
    device: "phone",
  },
  {
    id: "accounts",
    label: "Accounts office",
    icon: Wallet,
    title: "Know who has paid, without the receipt book.",
    description:
      "Mobile Money payments land against the right pupil, and a receipt goes to the parent automatically.",
    points: [
      "A live balance for every pupil",
      "Remind every parent who owes in one step",
      "Daily totals by payment method",
    ],
    screenDescription:
      "Example fees screen: GH₵ 6,820 collected today from 23 payments, and a list of pupils marked paid, part-paid or owing.",
    highlight: {
      icon: BadgeCheck,
      title: "GH₵ 200.00 received",
      detail: "Mobile Money · Efua Owusu",
    },
    device: "browser",
  },
  {
    id: "parent",
    label: "Parent",
    icon: Smartphone,
    title: "Parents see what matters.",
    description:
      "Attendance, fees and results in one place on a smartphone — and the same updates by SMS on any phone.",
    points: [
      "Pay fees with Mobile Money",
      "Download report cards as soon as they are ready",
      "Every message from the school in one place",
    ],
    screenDescription:
      "Example parent view on a phone for Efua Owusu in JHS 2A: 97% attendance, a fees balance of GH₵ 450.00 with a Pay with MoMo button, and her latest results.",
    highlight: { icon: FileText, title: "Report card ready", detail: "Term 1 · JHS 2A" },
    device: "phone",
  },
];
