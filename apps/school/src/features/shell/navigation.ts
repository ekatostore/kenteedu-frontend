import { can } from "@/features/auth/access";
import type { Account } from "@/features/auth/schemas";

/**
 * The sidebar (04/01, 04/02, 03/14). Each link names the permission module its page needs,
 * so people only see what their role can open, and links of turned-off modules disappear
 * (the API leaves them out of the permission map). A section with nothing in it is left out.
 *
 * Teachers (data scope "own classes") get the Teaching section of 03/14 instead of the
 * whole-school lists. Library, transport, hostel and the other operations modules come when
 * the API has them.
 */

export interface NavItem {
  label: string;
  href: string;
  /** Any of these modules with `action` ("view" unless said) shows the link. Empty: everyone. */
  modules: string[];
  action?: "view" | "export";
}

export interface NavSection {
  label: string | null;
  items: NavItem[];
}

type NavFacts = Pick<Account, "permissions" | "enabled_modules" | "role">;

function item(label: string, href: string, ...modules: string[]): NavItem {
  return { label, href, modules };
}

/** Reports & analytics (04/06): its reports need a module's export right. */
const REPORTS: NavItem = {
  label: "Reports & Analytics",
  href: "/reports",
  modules: ["students", "exams", "attendance", "fees"],
  action: "export",
};

const SCHOOL_WIDE: NavSection[] = [
  {
    label: "Academics",
    items: [
      item("Students", "/students", "students"),
      item("Staff", "/staff", "staff"),
      item("Guardians", "/guardians", "guardians"),
      item("Classes", "/classes", "classes"),
      item("Subjects", "/subjects", "subjects"),
      item("Timetable", "/timetable", "timetable"),
      item("Attendance", "/attendance", "attendance"),
      item("Exams & Results", "/exams", "exams"),
      item("Lesson Notes", "/lesson-notes", "lesson_notes"),
    ],
  },
];

const TEACHING: NavSection[] = [
  {
    label: "Teaching",
    items: [
      item("My Classes", "/classes", "classes"),
      item("Attendance", "/attendance", "attendance"),
      item("Gradebook", "/exams/gradebook", "exams"),
      item("Lesson Notes", "/lesson-notes", "lesson_notes"),
      item("Timetable", "/timetable", "timetable"),
      item("Report Cards", "/report-cards", "report_cards"),
    ],
  },
];

const FAMILY: NavSection[] = [
  {
    label: "My school",
    items: [
      item("Timetable", "/timetable", "timetable"),
      item("Attendance", "/attendance", "attendance"),
      item("Report Cards", "/report-cards", "report_cards"),
    ],
  },
];

const SHARED: NavSection[] = [
  {
    label: "Communication",
    items: [
      item("Announcements", "/announcements", "announcements"),
      item("Messages", "/messages", "messages"),
      item("Newsletters", "/newsletters", "newsletters"),
    ],
  },
  {
    label: "Operations",
    items: [
      item("Fees & Payments", "/fees", "fees"),
      item("Library", "/library", "library"),
      item("Transport", "/transport", "transport"),
      item("Hostel", "/hostel", "hostel"),
      item("Inventory", "/inventory", "inventory"),
      item("Documents", "/documents", "documents"),
      item("Discipline", "/discipline", "discipline"),
      item("Health", "/health", "health"),
    ],
  },
  {
    label: "Administration",
    items: [
      REPORTS,
      item("Academic Setup", "/academic-setup", "academic_setup"),
      item("Settings", "/settings", "settings", "users", "roles", "audit_log"),
    ],
  },
];

export function navigationFor(account: NavFacts): NavSection[] {
  const kind = account.role.kind;
  const own = kind === "staff" && account.role.data_scope === "own_classes";
  const main = kind === "staff" ? (own ? TEACHING : SCHOOL_WIDE) : FAMILY;
  const sections: NavSection[] = [
    { label: null, items: [item("Dashboard", "/dashboard")] },
    ...main,
    ...SHARED,
  ];
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (link) =>
          link.modules.length === 0 ||
          link.modules.some((module) => can(account, module, link.action ?? "view")),
      ),
    }))
    .filter((section) => section.items.length > 0);
}

/** The link to mark as the current page: the longest one that the path is on or under. */
export function activeHref(pathname: string, sections: NavSection[]): string | null {
  let best: string | null = null;
  for (const section of sections) {
    for (const link of section.items) {
      const on = pathname === link.href || pathname.startsWith(`${link.href}/`);
      if (on && (best === null || link.href.length > best.length)) best = link.href;
    }
  }
  return best;
}
