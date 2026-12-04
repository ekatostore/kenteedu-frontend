import { dayHeading } from "@/lib/format";

/** Items (newest first) in runs by day: [{heading: "Today", items}, {heading: "Yesterday", …}]. */
export function groupByDay<T extends { created_at: string }>(
  items: readonly T[],
  now: Date = new Date(),
): { heading: string; items: T[] }[] {
  const groups: { heading: string; items: T[] }[] = [];
  for (const item of items) {
    const heading = dayHeading(item.created_at, now);
    const last = groups.at(-1);
    if (last && last.heading === heading) last.items.push(item);
    else groups.push({ heading, items: [item] });
  }
  return groups;
}

/** "a@x.com, b@y.com\nc@z.com" → ["a@x.com", "b@y.com", "c@z.com"] (blank parts dropped). */
export function emailList(value: string): string[] {
  return value
    .split(/[\s,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The first address that doesn't look like one, or null. The API checks properly. */
export function badEmail(emails: readonly string[]): string | null {
  return emails.find((email) => !EMAIL.test(email)) ?? null;
}
