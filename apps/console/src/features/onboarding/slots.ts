/**
 * Demo times (02/16). The API's rules (apps/onboarding/scheduling.py): working days,
 * 08:00–17:00 Ghana time, within 3 months, never over another demo of the same host. Ghana
 * keeps GMT all year, so a Ghana time is the same instant as UTC.
 */

export const DAY_START_MINUTES = 8 * 60;
export const DAY_END_MINUTES = 17 * 60;
export const STEP_MINUTES = 30;
export const MAX_DAYS_AHEAD = 90;
export const DURATIONS = [30, 45, 60] as const;

export interface Booking {
  starts_at: string;
  ends_at: string;
}

export type SlotState = "free" | "booked" | "past";

export interface Slot {
  time: string;
  period: "morning" | "afternoon";
  state: SlotState;
}

function hhmm(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The instant a Ghana date and time stands for. */
export function ghanaInstant(date: string, time: string): number {
  return Date.parse(`${date}T${time}:00Z`);
}

/** Today's date in Ghana: "2026-11-29". */
export function ghanaToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

export function isWorkingDay(date: string): boolean {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
}

/** The last day a demo can be booked for. */
export function latestDay(now: Date = new Date()): string {
  return addDays(ghanaToday(now), MAX_DAYS_AHEAD);
}

/**
 * Where the date starts: today if it's a working day with time left for a half-hour demo,
 * otherwise the next working day.
 */
export function firstBookableDay(now: Date = new Date()): string {
  const today = ghanaToday(now);
  const minutesNow = now.getUTCHours() * 60 + now.getUTCMinutes();
  if (isWorkingDay(today) && minutesNow < DAY_END_MINUTES - DURATIONS[0]) return today;
  let day = addDays(today, 1);
  while (!isWorkingDay(day)) day = addDays(day, 1);
  return day;
}

/** Why a date can't be used, in the API's words, or null when it's fine. */
export function dateProblem(date: string, now: Date = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Choose a date.";
  if (date < ghanaToday(now)) return "Choose today or a later date.";
  if (date > latestDay(now)) return "Choose a date in the next 3 months.";
  if (!isWorkingDay(date)) return "Demos are on working days — choose Monday to Friday.";
  return null;
}

/** Every half-hour start that fits the duration before 17:00, and whether it's free. */
export function slotsFor(
  date: string,
  duration: number,
  booked: readonly Booking[],
  now: Date = new Date(),
): Slot[] {
  const slots: Slot[] = [];
  for (let start = DAY_START_MINUTES; start + duration <= DAY_END_MINUTES; start += STEP_MINUTES) {
    const time = hhmm(start);
    const from = ghanaInstant(date, time);
    const to = from + duration * 60_000;
    let state: SlotState = "free";
    if (from <= now.getTime()) state = "past";
    else if (
      booked.some(
        (booking) => from < Date.parse(booking.ends_at) && Date.parse(booking.starts_at) < to,
      )
    ) {
      state = "booked";
    }
    slots.push({ time, period: start < 12 * 60 ? "morning" : "afternoon", state });
  }
  return slots;
}

/** endTime("08:30", 45) → "09:15". */
export function endTime(time: string, duration: number): string {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hhmm(hours * 60 + minutes + duration);
}
