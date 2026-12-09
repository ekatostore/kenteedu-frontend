import type { Action } from "@/features/auth/access";

export const SETTINGS_TABS = [
  { key: "general", label: "General", href: "/settings/general", module: "settings" },
  {
    key: "subscription",
    label: "Subscription",
    href: "/settings/subscription",
    module: "settings",
  },
  { key: "modules", label: "Modules", href: "/settings/modules", module: "settings" },
  {
    key: "campuses",
    label: "Campuses",
    href: "/settings/campuses",
    module: "settings",
    optional: "multi-campus",
  },
  { key: "users", label: "Users", href: "/settings/users", module: "users" },
  { key: "roles", label: "Roles & permissions", href: "/settings/roles", module: "roles" },
  { key: "audit-log", label: "Audit log", href: "/settings/audit-log", module: "audit_log" },
  {
    key: "recycle-bin",
    label: "Recycle bin",
    href: "/settings/recycle-bin",
    module: "settings",
  },
  {
    key: "chat",
    label: "Chat",
    href: "/settings/chat",
    module: "settings",
    optional: "messaging",
  },
  {
    key: "integrations",
    label: "Integrations",
    href: "/settings/integrations",
    module: "settings",
  },
  {
    key: "support-access",
    label: "Support access",
    href: "/settings/support-access",
    module: "settings",
  },
] as const;

export type SettingsTab = (typeof SETTINGS_TABS)[number]["key"];

type Can = (module: string, action?: Action) => boolean;

export function visibleTabs(can: Can, enabled: readonly string[] = []) {
  return SETTINGS_TABS.filter(
    (tab) => can(tab.module) && (!("optional" in tab) || enabled.includes(tab.optional)),
  );
}

export function firstTab(can: Can, enabled: readonly string[] = []): string | null {
  return visibleTabs(can, enabled)[0]?.href ?? null;
}
