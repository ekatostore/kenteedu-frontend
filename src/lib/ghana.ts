/** Ghana-specific reference data and helpers. */

/** The 16 regions of Ghana (since 2019), alphabetical. */
export const regions = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
] as const;

export type Region = (typeof regions)[number];

// Local numbers: 0 + 9 digits, where the first of those digits is 2–5
// (mobile 02x/05x, fixed lines 03x). International: +233 or 233 instead of the 0.
const GHANA_PHONE = /^(?:\+?233|0)([2-5]\d{8})$/;

function compact(input: string): string {
  return input.replace(/[\s\-().]/g, "");
}

export function isGhanaPhone(input: string): boolean {
  return GHANA_PHONE.test(compact(input));
}

/** "024 813 5520" / "+233 24 813 5520" → "+233248135520". Returns null if not a Ghana number. */
export function toE164GhanaPhone(input: string): string | null {
  const match = GHANA_PHONE.exec(compact(input));
  return match?.[1] ? `+233${match[1]}` : null;
}

/** "+233248135520" → "024 813 5520" — how Ghanaians write numbers. */
export function formatGhanaPhone(e164: string): string {
  const national = e164.replace(/^\+233/, "");
  if (!/^\d{9}$/.test(national)) return e164;
  return `0${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
}

/** Today's date in Ghana (Africa/Accra, UTC+0 all year) as YYYY-MM-DD. */
export function todayInGhana(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Africa/Accra" });
}

/** Add days to a YYYY-MM-DD date. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isWeekend(isoDate: string): boolean {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

/** "2026-11-26" → "Thursday 26 November" */
export function formatLongDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

/** "2026-11-26" → "Thu 26 Nov" */
export function formatShortDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
