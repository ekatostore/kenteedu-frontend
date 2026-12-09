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

export const STAGE_FILTERS = ["all", ...STAGES] as const;
export type StageFilter = (typeof STAGE_FILTERS)[number];

export function isStageFilter(value: string | null): value is StageFilter {
  return value !== null && (STAGE_FILTERS as readonly string[]).includes(value);
}

export function planBadge(plan: string): { label: string; tone: Tone } {
  if (plan === "yearly") return { label: "Yearly", tone: "brand" };
  if (plan === "term") return { label: "Term", tone: "accent" };
  return { label: "Not sure", tone: "neutral" };
}

export function isOpen(stage: Stage): boolean {
  return stage !== "declined" && stage !== "school_created";
}
