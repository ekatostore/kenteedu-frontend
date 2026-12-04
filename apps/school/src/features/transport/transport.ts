/** Transport: what the pages share that needs no React (tested in transport.test.ts). */

export const DIRECTIONS = [
  { value: "both", label: "Both ways" },
  { value: "morning", label: "Mornings only" },
  { value: "afternoon", label: "Afternoons only" },
] as const;

/** Which trip to open first: the morning before noon, the afternoon after. */
export function tripNow(now: Date): "morning" | "afternoon" {
  return now.getHours() < 12 ? "morning" : "afternoon";
}

/** "450.00" → "GH₵ 450", null → "" */
export function fareText(value: string | null): string {
  if (value === null || value === "") return "";
  return `GH₵ ${Number(value).toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;
}

export interface StopRow {
  id: string;
  name: string;
  pickup_at: string;
  dropoff_at: string;
}

/** Stops for the API: names trimmed, empty rows left out, times or null. */
export function stopsBody(rows: StopRow[]) {
  return rows
    .filter((row) => row.name.trim())
    .map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      name: row.name.trim(),
      pickup_at: row.pickup_at || null,
      dropoff_at: row.dropoff_at || null,
    }));
}

/** "Boarded 2 of 3" and whether every rider is marked. */
export function registerCount(marks: (boolean | null | undefined)[]) {
  const marked = marks.filter((mark) => mark !== null && mark !== undefined).length;
  const boarded = marks.filter((mark) => mark === true).length;
  return { marked, boarded, complete: marked === marks.length };
}

/** A local date as YYYY-MM-DD (not toISOString, which is UTC). */
export function isoDay(day: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
