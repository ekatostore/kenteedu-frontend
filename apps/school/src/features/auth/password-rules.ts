/**
 * The password rules on 03/09 and 03/11, checked as the person types (backend
 * apps/access/passwords.py). "Not used before" and Django's common-password checks need the
 * API: the reset page asks it (password-reset/check/), and every form shows its answer.
 */

export const MIN_LENGTH = 10;

export interface Rule {
  key: string;
  label: string;
  met: boolean;
}

export function checkPassword(password: string): Rule[] {
  return [
    {
      key: "length",
      label: `At least ${MIN_LENGTH} characters`,
      met: password.length >= MIN_LENGTH,
    },
    { key: "number", label: "A number", met: /\d/.test(password) },
    { key: "symbol", label: "A symbol", met: /[^A-Za-z0-9\s]/.test(password) },
  ];
}

/** 0–4 for the bar: rules met, plus one for 14+ characters with mixed case (as the API). */
export function strength(password: string): number {
  let score = checkPassword(password).filter((rule) => rule.met).length;
  if (
    password.length >= 14 &&
    password.toLowerCase() !== password &&
    password.toUpperCase() !== password
  ) {
    score += 1;
  }
  return Math.min(score, 4);
}

/** The first problem as a sentence for the field, or null when the rules are met. */
export function passwordProblem(password: string): string | null {
  if (!password) return "Choose a password.";
  const missing = checkPassword(password).find((rule) => !rule.met);
  if (!missing) return null;
  switch (missing.key) {
    case "length":
      return `Use at least ${MIN_LENGTH} characters.`;
    case "number":
      return "Add a number.";
    default:
      return "Add a symbol, like ! or #.";
  }
}

export function confirmProblem(password: string, confirm: string): string | null {
  if (!confirm) return "Type the password again.";
  return confirm === password ? null : "The passwords don’t match.";
}

/** Six digits, ignoring spaces the person (or their phone) typed. */
export function cleanCode(value: string): string {
  return value.replace(/\s/g, "");
}

export function codeProblem(value: string): string | null {
  return /^\d{6}$/.test(cleanCode(value)) ? null : "Enter the 6-digit code.";
}

/** "0:42" for the resend countdown. */
export function countdownText(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}
