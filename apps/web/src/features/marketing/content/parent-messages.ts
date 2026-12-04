import {
  BadgeCheck,
  CalendarClock,
  FileText,
  Megaphone,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * "What parents receive" — sample SMS for a made-up school and pupil.
 *
 * Every message must fit in one SMS: 160 characters of the basic SMS character set, so write
 * "GHS" (not ₵) and straight quotes ' (not ’). A unit test checks this.
 * Phone numbers are deliberately not real.
 * TODO(confirm): sender ID in the school's name, and the parent app, before launch.
 */

/** Alphanumeric sender ID: at most 11 characters. */
export const SMS_SENDER = "NORTHBRIDGE";

export interface ParentMessage {
  id: string;
  label: string;
  icon: LucideIcon;
  /** When it is sent. */
  when: string;
  time: string;
  text: string;
}

export const parentMessages: readonly ParentMessage[] = [
  {
    id: "absence",
    label: "Absence alert",
    icon: CalendarClock,
    when: "Minutes after the morning register",
    time: "08:21",
    text: "Dear Mrs Owusu, Efua (JHS 2A) was marked absent today, Mon 18 Nov. If this is unexpected, please call the school on 024 000 0000. Northbridge Academy",
  },
  {
    id: "fees",
    label: "Fees reminder",
    icon: Wallet,
    when: "When a balance falls due",
    time: "10:05",
    text: "Dear Mrs Owusu, Efua's Term 1 fees balance is GHS 450.00. Pay by Mobile Money to 024 000 0000, ref NBA-0412, or at the school office. Thank you.",
  },
  {
    id: "receipt",
    label: "Payment received",
    icon: BadgeCheck,
    when: "As soon as a payment arrives",
    time: "14:37",
    text: "Received GHS 200.00 for Efua Owusu by Mobile Money on 18 Nov. New balance: GHS 250.00. Receipt NBA-R1093. Thank you. Northbridge Academy",
  },
  {
    id: "results",
    label: "Results ready",
    icon: FileText,
    when: "When report cards are published",
    time: "16:00",
    text: "Efua's Term 1 report card is ready: average 84.8, 3rd of 38 in JHS 2A. Collect a printed copy at school or view it in the parent app. Northbridge Academy",
  },
  {
    id: "notice",
    label: "School notice",
    icon: Megaphone,
    when: "Whenever the school sends one",
    time: "18:30",
    text: "Reminder: PTA meeting this Saturday, 23 Nov, 9:00am in the school hall. All parents are encouraged to attend. Northbridge Academy",
  },
];

export const parentMessageFacts = [
  "Works on any phone — no smartphone, data or app needed",
  "Sent automatically, in your school’s name",
  "SMS credits are included in every plan",
] as const;
