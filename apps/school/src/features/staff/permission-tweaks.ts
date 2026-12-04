import { toggle, type Permissions } from "@/features/settings/roles";

/**
 * One person's permissions on top of their role (G4): "extra" adds actions the role doesn't
 * have, "removed" takes away actions it has. The screen shows what they end up with and
 * works the two lists out again from that.
 */

export interface Tweaks {
  extra: Permissions;
  removed: Permissions;
}

function sorted(actions: Iterable<string>): string[] {
  return [...new Set(actions)].sort();
}

/** What the role plus the tweaks gives. */
export function combined(role: Permissions, tweaks: Tweaks): Permissions {
  const result: Permissions = {};
  for (const key of new Set([...Object.keys(role), ...Object.keys(tweaks.extra)])) {
    const removed = new Set(tweaks.removed[key] ?? []);
    const actions = sorted([...(role[key] ?? []), ...(tweaks.extra[key] ?? [])]).filter(
      (action) => !removed.has(action),
    );
    if (actions.length > 0) result[key] = actions;
  }
  return result;
}

/** The extra and removed lists that turn the role into `wanted`. */
export function tweaksFor(role: Permissions, wanted: Permissions): Tweaks {
  const extra: Permissions = {};
  const removed: Permissions = {};
  for (const key of new Set([...Object.keys(role), ...Object.keys(wanted)])) {
    const has = new Set(role[key] ?? []);
    const want = new Set(wanted[key] ?? []);
    const added = sorted([...want].filter((action) => !has.has(action)));
    const taken = sorted([...has].filter((action) => !want.has(action)));
    if (added.length > 0) extra[key] = added;
    if (taken.length > 0) removed[key] = taken;
  }
  return { extra, removed };
}

/** Tick or untick one box (view rules as on Roles & permissions). */
export function tick(
  role: Permissions,
  tweaks: Tweaks,
  module: string,
  action: string,
  on: boolean,
): Tweaks {
  return tweaksFor(role, toggle(combined(role, tweaks), module, action, on));
}

/** "added" / "removed" / null: how a box differs from the role, for the screen. */
export function difference(
  role: Permissions,
  tweaks: Tweaks,
  module: string,
  action: string,
): "added" | "removed" | null {
  if (tweaks.extra[module]?.includes(action)) return "added";
  if (tweaks.removed[module]?.includes(action) && role[module]?.includes(action)) return "removed";
  return null;
}

export function tweakCount(tweaks: Tweaks): number {
  return [...Object.values(tweaks.extra), ...Object.values(tweaks.removed)].reduce(
    (total, actions) => total + actions.length,
    0,
  );
}
