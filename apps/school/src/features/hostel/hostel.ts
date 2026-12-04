/** Hostel: what the pages share that needs no React (tested in hostel.test.ts). */

export const GENDERS = [
  { value: "female", label: "Girls" },
  { value: "male", label: "Boys" },
  { value: "mixed", label: "Boys and girls" },
] as const;

export const EXEAT_KINDS = [
  { value: "weekend", label: "Weekend" },
  { value: "family", label: "Family matter" },
  { value: "medical", label: "Medical" },
  { value: "event", label: "School event" },
  { value: "other", label: "Other" },
] as const;

export const ROLL_STATUSES = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "exeat", label: "On exeat" },
  { value: "sick_bay", label: "Sick bay" },
] as const;

/** "1200.00" → "GH₵ 1,200", null → "" */
export function feeText(value: string | null): string {
  if (value === null || value === "") return "";
  return `GH₵ ${Number(value).toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;
}

export interface RoomRow {
  id: string;
  name: string;
  beds: string;
}

/** Rooms for the API: names trimmed, empty rows left out, at least one bed. */
export function roomsBody(rows: RoomRow[]) {
  return rows
    .filter((row) => row.name.trim())
    .map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      name: row.name.trim(),
      beds: Math.max(1, Math.round(Number(row.beds) || 1)),
    }));
}

/** A local date and time as the value of an <input type="datetime-local">. */
export function localInput(at: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

/** The next Friday at 15:00 and the Sunday after at 17:00: a weekend exeat's usual times. */
export function weekendTimes(now: Date): { leaves: string; back: string } {
  const friday = new Date(now);
  friday.setHours(15, 0, 0, 0);
  const ahead = (5 - friday.getDay() + 7) % 7;
  friday.setDate(friday.getDate() + ahead);
  if (friday <= now) friday.setDate(friday.getDate() + 7);
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);
  sunday.setHours(17, 0, 0, 0);
  return { leaves: localInput(friday), back: localInput(sunday) };
}

/** "Fri 5 Dec, 15:00" */
export function moment(value: string): string {
  const at = new Date(value);
  const day = at.toLocaleDateString("en-GB", { weekday: "short" });
  const month = at.toLocaleDateString("en-GB", { month: "short" });
  const time = `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
  return `${day} ${at.getDate()} ${month}, ${time}`;
}

export interface ExeatLike {
  status: "granted" | "out" | "back" | "cancelled";
  late: boolean;
}

export function exeatBadge(exeat: ExeatLike): {
  label: string;
  tone: "neutral" | "info" | "warning" | "success" | "danger";
} {
  if (exeat.status === "cancelled") return { label: "Cancelled", tone: "neutral" };
  if (exeat.status === "back") return { label: "Back", tone: "success" };
  if (exeat.status === "out")
    return exeat.late ? { label: "Late", tone: "danger" } : { label: "Out", tone: "warning" };
  return { label: "Granted", tone: "info" };
}

/** The roll call's counts and whether every boarder is marked. */
export function rollCount(marks: (string | null | undefined)[]) {
  const marked = marks.filter(Boolean).length;
  return {
    marked,
    present: marks.filter((mark) => mark === "present").length,
    absent: marks.filter((mark) => mark === "absent").length,
    complete: marked === marks.length,
  };
}
