import type { Catalogue, CatalogueModule } from "./api";

/** Roles & permissions (09/04): the matrix of modules × view/create/edit/delete/export. */
export type Permissions = Record<string, string[]>;

/** School Admins always keep these (backend apps/access/permissions.py ADMIN_MODULES). */
export const ADMIN_MODULES = new Set(["users", "roles", "settings", "audit_log"]);

const ORDER = ["view", "create", "edit", "delete", "export"];

function sorted(actions: Iterable<string>): string[] {
  return [...new Set(actions)].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

/** The modules to show: those that are on, then the names of those that are off. */
export function matrixRows(catalogue: Pick<Catalogue, "modules">): {
  on: CatalogueModule[];
  off: CatalogueModule[];
} {
  return {
    on: catalogue.modules.filter((module) => module.enabled),
    off: catalogue.modules.filter((module) => !module.enabled),
  };
}

/**
 * Tick or untick one box. Anything beyond "view" needs "view", so ticking create/edit/
 * delete/export ticks view too, and unticking view clears the row.
 */
export function toggle(
  permissions: Permissions,
  module: string,
  action: string,
  on: boolean,
): Permissions {
  const current = new Set(permissions[module] ?? []);
  if (on) {
    current.add(action);
    current.add("view");
  } else if (action === "view") {
    current.clear();
  } else {
    current.delete(action);
  }
  const next = { ...permissions };
  if (current.size === 0) delete next[module];
  else next[module] = sorted(current);
  return next;
}

/** Tick every action of a module, or none. */
export function setRow(
  permissions: Permissions,
  module: Pick<CatalogueModule, "key" | "actions">,
  on: boolean,
): Permissions {
  const next = { ...permissions };
  if (on) next[module.key] = sorted(module.actions);
  else delete next[module.key];
  return next;
}

export function samePermissions(a: Permissions, b: Permissions): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const left = sorted(a[key] ?? []).join(",");
    const right = sorted(b[key] ?? []).join(",");
    if (left !== right) return false;
  }
  return true;
}

/** "12 permissions in 5 modules". */
export function permissionSummary(permissions: Permissions): string {
  const modules = Object.values(permissions).filter((actions) => actions.length > 0);
  const total = modules.reduce((sum, actions) => sum + actions.length, 0);
  const noun = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
  return `${noun(total, "permission")} in ${noun(modules.length, "module")}`;
}
