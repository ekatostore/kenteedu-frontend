/**
 * The sidebar (02/02). Each link names the permission its page needs (backend
 * apps/console/roles.py), so people only see what their role can open. A section with
 * nothing visible is left out.
 */

export type BadgeKey = "newRequests" | "unreadNotifications";

export interface NavItem {
  label: string;
  href: string;
  /** null: every signed-in staff member. */
  permission: string | null;
  badge?: BadgeKey;
  /** Also active on deeper pages (/schools/abc). Off for links that are a sub-page. */
  matchChildren?: boolean;
}

export interface NavSection {
  label: string | null;
  items: NavItem[];
}

export const navigation: NavSection[] = [
  {
    label: null,
    items: [{ label: "Overview", href: "/", permission: "overview.view" }],
  },
  {
    label: "Onboarding",
    items: [
      {
        label: "Onboarding requests",
        href: "/onboarding",
        permission: "onboarding.view",
        badge: "newRequests",
        matchChildren: true,
      },
      {
        label: "Notifications",
        href: "/notifications",
        permission: null,
        badge: "unreadNotifications",
      },
    ],
  },
  {
    label: "Tenants",
    items: [
      { label: "Schools", href: "/schools", permission: "schools.view", matchChildren: true },
      { label: "Create school", href: "/schools/new", permission: "schools.manage" },
      { label: "Databases", href: "/databases", permission: "databases.manage" },
      {
        label: "Backups",
        href: "/backups",
        permission: "databases.manage",
        matchChildren: true,
      },
    ],
  },
  {
    label: "Billing",
    items: [
      { label: "Plans & pricing", href: "/billing/pricing", permission: "billing.view" },
      { label: "Subscriptions", href: "/billing/subscriptions", permission: "billing.view" },
      {
        label: "Invoices",
        href: "/billing/invoices",
        permission: "billing.view",
        matchChildren: true,
      },
    ],
  },
  {
    label: "Communication",
    items: [
      {
        label: "Newsletters",
        href: "/newsletters",
        permission: "newsletters.view",
        matchChildren: true,
      },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Team & access", href: "/team", permission: "team.view" },
      { label: "Audit log", href: "/audit-log", permission: "audit.view" },
      { label: "Settings", href: "/settings", permission: "settings.view" },
      { label: "System health", href: "/system", permission: "settings.view" },
    ],
  },
];

export function visibleNavigation(can: (permission: string) => boolean): NavSection[] {
  return navigation
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => item.permission === null || can(item.permission)),
    }))
    .filter((section) => section.items.length > 0);
}

/** Which link is the current page: the longest match wins (/schools/new over /schools). */
export function activeHref(pathname: string, sections: NavSection[]): string | null {
  let best: string | null = null;
  for (const item of sections.flatMap((section) => section.items)) {
    const exact = pathname === item.href;
    const child = item.matchChildren && item.href !== "/" && pathname.startsWith(`${item.href}/`);
    if ((exact || child) && (best === null || item.href.length > best.length)) best = item.href;
  }
  return best;
}
