/**
 * The onboarding pipeline as the console shows it (02/11, 02/12). The rules for which stage
 * can follow which live in the API (apps/onboarding/stages.py); the request says what its
 * next stages are, so nothing here decides what's allowed.
 */

export const STAGES = [
  "new",
  "contacted",
  "demo_booked",
  "approved",
  "school_created",
  "declined",
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  demo_booked: "Demo booked",
  approved: "Approved",
  school_created: "School created",
  declined: "Declined",
};

type Tone = "accent" | "info" | "success" | "danger" | "neutral" | "brand";

export const STAGE_TONES: Record<Stage, Tone> = {
  new: "accent",
  contacted: "info",
  demo_booked: "info",
  approved: "success",
  school_created: "success",
  declined: "danger",
};

/** The tabs on 02/11, in order. */
export const STAGE_FILTERS = ["all", ...STAGES] as const;
export type StageFilter = (typeof STAGE_FILTERS)[number];

export function isStageFilter(value: string | null): value is StageFilter {
  return value !== null && (STAGE_FILTERS as readonly string[]).includes(value);
}

/** The plan badge: "Yearly" on green, "Term" on gold, "Not sure" on cream. */
export function planBadge(plan: string): { label: string; tone: Tone } {
  if (plan === "yearly") return { label: "Yearly", tone: "brand" };
  if (plan === "term") return { label: "Term", tone: "accent" };
  return { label: "Not sure", tone: "neutral" };
}

/** Open requests can still be worked on; declined and created ones are finished. */
export function isOpen(stage: Stage): boolean {
  return stage !== "declined" && stage !== "school_created";
}
