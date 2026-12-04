/**
 * School app formatting (en-GH), the same as the console's: money in cedis, counts and dates as the designs show them.
 * Money arrives from the API as strings ("31200.00"); parse it with toAmount().
 */

const LOCALE = "en-GH";

export function toAmount(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "GH₵ 31,200" (no pesewas when there are none), "GH₵ 9,600.50". */
export function cedis(value: string | number | null | undefined): string {
  const amount = toAmount(value);
  return `GH₵ ${Number.isInteger(amount) ? whole.format(amount) : two.format(amount)}`;
}

const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** "GH₵ 412k", "GH₵ 12.5k", "GH₵ 1.2m", "GH₵ 950" for the headline cards. */
export function cedisCompact(value: string | number | null | undefined): string {
  const amount = toAmount(value);
  const size = Math.abs(amount);
  if (size >= 1_000_000) return `GH₵ ${oneDecimal.format(amount / 1_000_000)}m`;
  if (size >= 100_000) return `GH₵ ${whole.format(amount / 1_000)}k`;
  if (size >= 1_000) return `GH₵ ${oneDecimal.format(amount / 1_000)}k`;
  return `GH₵ ${whole.format(amount)}`;
}

export function count(value: number): string {
  return whole.format(value);
}

/** A calendar date from the API ("2026-12-18") without a timezone shift. */
export function parseDay(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

/** "Monday 23 November 2026". */
export function longDate(value: string | Date): string {
  const date = typeof value === "string" ? parseDay(value) : value;
  const weekday = date.toLocaleDateString(LOCALE, { weekday: "long" });
  return `${weekday} ${date.getDate()} ${date.toLocaleDateString(LOCALE, { month: "long" })} ${date.getFullYear()}`;
}

/** "18 Dec". */
export function dayMonth(value: string | Date): string {
  const date = typeof value === "string" ? parseDay(value) : value;
  return `${date.getDate()} ${date.toLocaleDateString(LOCALE, { month: "short" })}`;
}

/** "12:43" (24-hour, as the designs show times). */
export function clock(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false });
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Whole days from `date` to `now` by the calendar (yesterday 23:59 is 1 day ago). */
export function daysAgo(value: string | Date, now: Date = new Date()): number {
  const date = typeof value === "string" ? new Date(value) : value;
  return Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000);
}

/** "Thu 26 Nov", with the year only when it isn't this year. */
export function shortDay(value: string | Date, now: Date = new Date()): string {
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? parseDay(value)
      : new Date(value);
  const weekday = date.toLocaleDateString(LOCALE, { weekday: "short" });
  const year = date.getFullYear() === now.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${weekday} ${dayMonth(date)}${year}`;
}

/**
 * How long ago a request came in (02/11): "Just now", "12 min ago", "2 h ago",
 * "Yesterday", then "20 Nov" (and the year when it isn't this year).
 */
export function ago(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  const days = daysAgo(date, now);
  if (days <= 0) {
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;
    return `${Math.floor(minutes / 60)} h ago`;
  }
  if (days === 1) return "Yesterday";
  const year = date.getFullYear() === now.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${dayMonth(date)}${year}`;
}

/** A heading for a day's group of items (02/13): "Today", "Yesterday", "Monday 23 November". */
export function dayHeading(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const days = daysAgo(date, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  const weekday = date.toLocaleDateString(LOCALE, { weekday: "long" });
  const month = date.toLocaleDateString(LOCALE, { month: "long" });
  const year = date.getFullYear() === now.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${weekday} ${date.getDate()} ${month}${year}`;
}

/** "Today 12:43", "Yesterday 16:20", "20 Nov 09:05" for activity timelines. */
export function stamp(value: string, now: Date = new Date()): string {
  const days = daysAgo(value, now);
  const day = days <= 0 ? "Today" : days === 1 ? "Yesterday" : ago(value, now);
  return `${day} ${clock(value)}`;
}

/**
 * When something happened, as the activity list shows it: "10:20" today, "Yest."
 * yesterday, "18 Dec" before that.
 */
export function when(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000);
  if (date >= startOfToday) {
    return date.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false });
  }
  if (date >= startOfYesterday) return "Yest.";
  return dayMonth(date);
}

/** Database and backup sizes: "2.4 GB", "812 MB", "96 KB". */
export function bytes(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const units = ["bytes", "KB", "MB", "GB", "TB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  if (unit === 0) return `${whole.format(size)} bytes`;
  return `${size >= 100 ? whole.format(size) : oneDecimal.format(size)} ${units[unit]}`;
}
