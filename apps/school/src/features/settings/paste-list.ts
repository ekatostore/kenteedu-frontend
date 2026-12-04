/**
 * "Several (paste a list)" on Invite users (09/11): one person per line, as
 * "Full name, email or phone, role" (commas or tabs, so a spreadsheet's rows paste in).
 * The role is optional; it can be the role's name ("Teacher") or its key.
 */
export interface PastedRow {
  line: number;
  full_name: string;
  identifier: string;
  role: string;
}

export interface PasteResult {
  rows: PastedRow[];
  problems: { line: number; message: string }[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s()-]{9,16}$/;

export const MAX_ROWS = 200;

function looksLikeContact(value: string): boolean {
  return EMAIL.test(value) || PHONE.test(value);
}

export function parseList(text: string): PasteResult {
  const rows: PastedRow[] = [];
  const problems: PasteResult["problems"] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    if (!raw.trim()) return;
    const parts = raw.split(raw.includes("\t") ? "\t" : ",").map((part) => part.trim());
    const [first = "", second = "", third = ""] = parts;
    // Some lists put the contact first.
    const [full_name, identifier] =
      looksLikeContact(first) && !looksLikeContact(second) ? [second, first] : [first, second];
    if (full_name.replace(/\s+/g, " ").length < 2) {
      problems.push({ line, message: `Line ${line}: add the person’s full name.` });
      return;
    }
    if (!looksLikeContact(identifier)) {
      problems.push({ line, message: `Line ${line}: add an email address or a phone number.` });
      return;
    }
    rows.push({ line, full_name: full_name.replace(/\s+/g, " "), identifier, role: third });
  });
  if (rows.length > MAX_ROWS) {
    problems.push({ line: 0, message: `Invite at most ${MAX_ROWS} people at a time.` });
  }
  return { rows, problems };
}
