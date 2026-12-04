/** Library: what the pages share that needs no React (tested in library.test.ts). */

export const COPY_TONE: Record<string, "neutral" | "success" | "info" | "warning" | "danger"> = {
  available: "success",
  on_loan: "info",
  damaged: "warning",
  lost: "danger",
  withdrawn: "neutral",
};

export const CATEGORY_SUGGESTIONS = [
  "Textbook",
  "Reference",
  "Novel",
  "Storybook",
  "Poetry",
  "Drama",
  "Science",
  "History",
  "Religion",
  "Magazine",
];

/** Copy numbers typed or scanned: one per line, or separated by commas or spaces. */
export function parseNumbers(value: string): string[] {
  const seen = new Set<string>();
  const found: string[] = [];
  for (const part of value.split(/[\s,;]+/)) {
    const number = part.trim().toUpperCase();
    if (number && !seen.has(number)) {
      seen.add(number);
      found.push(number);
    }
  }
  return found;
}

/** "Due 17 Dec", "3 days late", "Back 4 Dec". */
export function loanLine(loan: {
  outcome: string;
  due_on: string;
  returned_on: string | null;
  days_late: number;
  outcome_label: string;
}): string {
  const day = (value: string) =>
    new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  if (loan.outcome === "out") {
    if (loan.days_late > 0)
      return `${loan.days_late} ${loan.days_late === 1 ? "day" : "days"} late · was due ${day(loan.due_on)}`;
    return `Due ${day(loan.due_on)}`;
  }
  return `${loan.outcome_label}${loan.returned_on ? ` ${day(loan.returned_on)}` : ""}`;
}
