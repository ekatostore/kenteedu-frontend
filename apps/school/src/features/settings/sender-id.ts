export const SENDER_MIN = 3;
export const SENDER_MAX = 11;

export function tidySender(name: string): string {
  return name.split(/\s+/).filter(Boolean).join(" ");
}

export function senderProblem(raw: string): string | null {
  const name = tidySender(raw);
  if (!name) return "Enter the name parents should see.";
  if (name.length < SENDER_MIN || name.length > SENDER_MAX) {
    return `Use ${SENDER_MIN} to ${SENDER_MAX} characters, spaces included.`;
  }
  if (!/^[A-Za-z0-9 ]+$/.test(name)) return "Use only letters, numbers and spaces.";
  if (!/[A-Za-z]/.test(name)) {
    return "Include at least one letter. Phones treat a number-only sender as a phone number.";
  }
  return null;
}

export type SenderState = "own" | "paused" | "waiting" | "platform";

export function senderState(overview: {
  own: { paused: boolean } | null;
  request: unknown;
}): SenderState {
  if (overview.own) return overview.own.paused ? "paused" : "own";
  return overview.request ? "waiting" : "platform";
}

export const SENDER_BADGES: Record<
  SenderState,
  { label: string; tone: "success" | "warning" | "danger" | "neutral" }
> = {
  own: { label: "Your own", tone: "success" },
  paused: { label: "Paused", tone: "danger" },
  waiting: { label: "Waiting for approval", tone: "warning" },
  platform: { label: "KenteEdu’s", tone: "neutral" },
};
