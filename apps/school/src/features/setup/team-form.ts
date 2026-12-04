import { isGhanaPhone } from "@/lib/phone";

/** One person to invite at launch (03/07). Nobody is invited until the school launches. */
export interface TeamRow {
  full_name: string;
  identifier: string;
  role: string;
}

export const emptyRow = (): TeamRow => ({ full_name: "", identifier: "", role: "" });

export type TeamErrors = Record<number, Partial<Record<keyof TeamRow, string>>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isBlank(row: TeamRow): boolean {
  return !row.full_name.trim() && !row.identifier.trim() && !row.role;
}

/** "024 551 2093" and "+233245512093" are the same person; so are emails in any case. */
function contactKey(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (trimmed.includes("@")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  return digits.startsWith("233") ? `0${digits.slice(3)}` : digits;
}

/** The API's checks (backend setup.save_team), by row. Blank rows are ignored. */
export function validateTeam(rows: TeamRow[], roles: string[]): TeamErrors {
  const errors: TeamErrors = {};
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    if (isBlank(row)) return;
    const problems: Partial<Record<keyof TeamRow, string>> = {};
    if (row.full_name.trim().length < 2) problems.full_name = "Enter their full name.";
    const contact = row.identifier.trim();
    const valid = contact.includes("@") ? EMAIL.test(contact) : isGhanaPhone(contact);
    if (!valid) problems.identifier = "Enter an email address or a Ghana phone number.";
    else if (seen.has(contactKey(contact))) problems.identifier = "This person is listed twice.";
    else seen.add(contactKey(contact));
    if (!roles.includes(row.role)) problems.role = "Choose a role.";
    if (Object.keys(problems).length > 0) errors[index] = problems;
  });
  return errors;
}

/**
 * The rows to save (blank ones dropped, the rest tidied), and where each one is on screen,
 * so the API's answers about "row 2" land on the right row.
 */
export function teamInput(rows: TeamRow[]): { rows: TeamRow[]; positions: number[] } {
  const kept: TeamRow[] = [];
  const positions: number[] = [];
  rows.forEach((row, index) => {
    if (isBlank(row)) return;
    kept.push({
      full_name: row.full_name.trim().replace(/\s+/g, " "),
      identifier: row.identifier.trim(),
      role: row.role,
    });
    positions.push(index);
  });
  return { rows: kept, positions };
}

/** The API's row errors ({"rows": {"1": {"role": ["…"]}}} arrives as "rows.1.role"). */
export function teamErrorsFromApi(
  fieldErrors: Readonly<Record<string, readonly string[]>>,
  positions: number[],
): TeamErrors {
  const errors: TeamErrors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const match = /^rows\.(\d+)\.(full_name|identifier|role)$/.exec(key);
    const message = messages[0];
    if (!match || !message) continue;
    const index = positions[Number(match[1])] ?? Number(match[1]);
    errors[index] = { ...errors[index], [match[2] as keyof TeamRow]: message };
  }
  return errors;
}
