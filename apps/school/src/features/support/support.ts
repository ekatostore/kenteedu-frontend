/** Support sign-in, the school's side: words for the page and the banner. Pure. */

import type { SupportSession } from "./api";

function time(value: string): string {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** "Until 14:30" (a support visit or an approval), or "" when unknown. */
export function untilLine(expiresAt: string | null | undefined): string {
  return expiresAt ? `until ${time(expiresAt)}` : "";
}

/** Minutes left, rounded up; 0 once it's over. */
export function minutesLeft(expiresAt: string | null | undefined, now: number): number {
  if (!expiresAt) return 0;
  return Math.max(Math.ceil((new Date(expiresAt).getTime() - now) / 60_000), 0);
}

/** One line for the history: what happened, and who decided. */
export function historyLine(session: SupportSession): string {
  switch (session.status) {
    case "declined":
      return `Declined${session.ended_by ? ` by ${session.ended_by}` : ""}${
        session.decline_note ? `: ${session.decline_note}` : ""
      }`;
    case "ended":
      return `Ended${session.ended_by ? ` by ${session.ended_by}` : ""}`;
    case "expired":
      return session.started_at ? "The hour ran out" : "Nobody answered in time";
    default:
      return session.status_label;
  }
}
