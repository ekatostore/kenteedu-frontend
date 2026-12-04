/** The six steps of the setup wizard (03/03–08), in order, with their addresses. */
export const STEPS = [
  { key: "profile", slug: "profile", label: "School profile", hint: "Name, contacts and logo" },
  {
    key: "academic_year",
    slug: "academic-year",
    label: "Academic year",
    hint: "Year, terms and grading",
  },
  { key: "modules", slug: "modules", label: "Modules", hint: "Choose what you need" },
  { key: "classes", slug: "classes", label: "Classes", hint: "Levels and sections" },
  { key: "team", slug: "team", label: "Team", hint: "Invite staff and roles" },
  { key: "review", slug: "review", label: "Review", hint: "Check and launch" },
] as const;

export type StepKey = (typeof STEPS)[number]["key"];
export type StepSlug = (typeof STEPS)[number]["slug"];

export function stepBySlug(slug: string | undefined): (typeof STEPS)[number] | null {
  return STEPS.find((step) => step.slug === slug) ?? null;
}

export function stepByKey(key: string): (typeof STEPS)[number] | null {
  return STEPS.find((step) => step.key === key) ?? null;
}

export function stepPath(key: StepKey): string {
  return `/setup/${stepByKey(key)?.slug ?? "profile"}`;
}

/** "Step 2 of 6", and the steps either side (null at the ends). */
export function around(key: StepKey) {
  const index = STEPS.findIndex((step) => step.key === key);
  return {
    number: index + 1,
    total: STEPS.length,
    previous: index > 0 ? (STEPS[index - 1] ?? null) : null,
    next: index < STEPS.length - 1 ? (STEPS[index + 1] ?? null) : null,
  };
}
