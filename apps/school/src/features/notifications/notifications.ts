import type { Notification, Preference } from "./api";

/** Notifications (07/03). */

export const CATEGORY_CHIPS = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "attendance", label: "Attendance" },
  { value: "fees", label: "Fees" },
  { value: "academics", label: "Academics" },
  { value: "communication", label: "Communication" },
  { value: "system", label: "System" },
] as const;

export type CategoryChip = (typeof CATEGORY_CHIPS)[number]["value"];

/** The chip becomes the API's filter: "unread" is a filter, the rest are categories. */
export function chipQuery(chip: string): { filter?: string; category?: string } {
  if (chip === "unread") return { filter: "unread" };
  if (chip && chip !== "all") return { category: chip };
  return {};
}

/** Group a page of notifications under day headings, keeping their order. */
export function byDay<T extends Pick<Notification, "created_at">>(
  items: T[],
  heading: (value: string) => string,
) {
  const groups: { heading: string; items: T[] }[] = [];
  for (const item of items) {
    const label = heading(item.created_at);
    const last = groups[groups.length - 1];
    if (last && last.heading === label) last.items.push(item);
    else groups.push({ heading: label, items: [item] });
  }
  return groups;
}

type Channels = Pick<Preference, "in_app" | "sms" | "email" | "push">;

/** The rows whose ticks differ from what's saved, as the API takes them. */
export function preferenceChanges(saved: Preference[], typed: Record<string, Channels>) {
  return saved.flatMap((row) => {
    const next = typed[row.event];
    if (!next) return [];
    if (
      next.in_app === row.in_app &&
      next.sms === row.sms &&
      next.email === row.email &&
      next.push === row.push
    )
      return [];
    return [{ event: row.event, ...next }];
  });
}

/** "This link is on this site": only same-site paths are followed. */
export const internalLink = (link: string) => link.startsWith("/") && !link.startsWith("//");
