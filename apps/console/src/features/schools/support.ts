/** The support tools on a school's page: what each state says. Pure. */

import type { SupportSession, Usage } from "./support-api";

export const REASON_MIN = 5;
export const REASON_MAX = 300;

export function reasonProblem(reason: string): string | null {
  const text = reason.trim();
  if (text.length < REASON_MIN) return "Say why you need to look (the school sees it).";
  if (text.length > REASON_MAX) return `Keep it under ${REASON_MAX} characters.`;
  return null;
}

function time(value: string): string {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** The session that matters now: mine and still open. */
export function currentSession(sessions: readonly SupportSession[]): SupportSession | null {
  return (
    sessions.find(
      (session) => session.mine && ["requested", "approved", "active"].includes(session.status),
    ) ?? null
  );
}

export function stateLine(session: SupportSession): string {
  switch (session.status) {
    case "requested":
      return session.request_expires_at
        ? `Waiting for a School Admin to approve (the request lapses at ${time(session.request_expires_at)}).`
        : "Waiting for a School Admin to approve.";
    case "approved":
      return `Approved${session.approved_by ? ` by ${session.approved_by}` : ""}. Open the school before ${time(session.expires_at)}.`;
    case "active":
      return `You’re signed in to the school, view only, until ${time(session.expires_at)}.`;
    case "declined":
      return `Declined${session.ended_by ? ` by ${session.ended_by}` : ""}${session.decline_note ? `: ${session.decline_note}` : "."}`;
    case "ended":
      return `Ended${session.ended_by ? ` by ${session.ended_by}` : ""}.`;
    default:
      return session.started_at ? "The hour ran out." : "Nobody answered in time.";
  }
}

export function canOpen(session: SupportSession | null): boolean {
  return session !== null && (session.status === "approved" || session.status === "active");
}

/** "1,240 of 2,000 SMS used · 760 left". */
export function smsLine(sms: Usage["sms"]): string {
  if (!sms) return "No billing period yet";
  const n = (value: number) => value.toLocaleString("en-GB");
  return `${n(sms.used)} of ${n(sms.allowance)} used · ${n(sms.left)} left`;
}

export function smsShare(sms: Usage["sms"]): number {
  if (!sms || sms.allowance <= 0) return 0;
  return Math.min(sms.used / sms.allowance, 1);
}

/** Students on roll against the number on the current invoice. */
export function studentsLine(students: NonNullable<Usage["students"]>): string {
  const n = (value: number) => value.toLocaleString("en-GB");
  if (!students.billed) return `${n(students.active)} on roll · none billed yet`;
  const more = students.active - students.billed;
  if (more > 0)
    return `${n(students.active)} on roll · ${n(students.billed)} billed (${n(more)} more than billed)`;
  return `${n(students.active)} on roll · ${n(students.billed)} billed`;
}

export function storageTotal(storage: NonNullable<Usage["storage"]>): number {
  return (
    (storage.documents.bytes ?? 0) +
    (storage.newsletter_pictures.bytes ?? 0) +
    (storage.attachments.bytes ?? 0) +
    storage.photos.count * 40_000
  );
}
