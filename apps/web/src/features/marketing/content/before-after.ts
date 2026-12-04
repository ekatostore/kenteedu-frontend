import {
  ClipboardCheck,
  FileText,
  FolderOpen,
  MessageCircle,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * "Before and after": everyday jobs, how schools often do them today, and with the system.
 * Compares ways of working, not named competitors. TODO(copy): final review before launch.
 */

export interface BeforeAfterRow {
  task: string;
  icon: LucideIcon;
  before: string;
  after: string;
}

export const beforeAfterRows: readonly BeforeAfterRow[] = [
  {
    task: "Attendance",
    icon: ClipboardCheck,
    before:
      "Paper registers, added up by hand at the end of term. Parents find out about absences later — if at all.",
    after:
      "Teachers take the register on a phone in a minute. Parents of absent pupils get an SMS straight away.",
  },
  {
    task: "Report cards",
    icon: FileText,
    before:
      "Scores copied from Excel into report forms, with positions worked out by hand over late nights.",
    after:
      "Teachers enter scores once. Grades, positions and printable report cards are produced for you.",
  },
  {
    task: "Fees",
    icon: Wallet,
    before: "Receipt books, queues at the bursar, and calling parents one by one about balances.",
    after:
      "Mobile Money payments land against the right pupil with a receipt. Remind everyone who owes in one step.",
  },
  {
    task: "Talking to parents",
    icon: MessageCircle,
    before:
      "Notices sent home in school bags, and busy WhatsApp groups where important messages get buried.",
    after:
      "Announcements reach every parent by SMS or the app — including parents without a smartphone.",
  },
  {
    task: "Records",
    icon: FolderOpen,
    before:
      "Admission files in cabinets and spreadsheets on one laptop. When it breaks, the records go with it.",
    after:
      "Every pupil’s record in one secure place, backed up daily, with a history of every change.",
  },
];
