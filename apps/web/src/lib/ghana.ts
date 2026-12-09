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

const GHANA_PHONE = /^(?:\+?233|0)([2-5]\d{8})$/;

function compact(input: string): string {
  return input.replace(/[\s\-().]/g, "");
}

export function isGhanaPhone(input: string): boolean {
  return GHANA_PHONE.test(compact(input));
}

export function toE164GhanaPhone(input: string): string | null {
  const match = GHANA_PHONE.exec(compact(input));
  return match?.[1] ? `+233${match[1]}` : null;
}

export function formatGhanaPhone(e164: string): string {
  const national = e164.replace(/^\+233/, "");
  if (!/^\d{9}$/.test(national)) return e164;
  return `0${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
}

export function todayInGhana(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Africa/Accra" });
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isWeekend(isoDate: string): boolean {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

export function formatLongDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function formatShortDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
