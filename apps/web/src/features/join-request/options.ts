/**
 * Answer options for the "Request to join" form. Values are stable ids sent to the API;
 * labels are what people see. TODO(copy): confirm the school types and visit areas.
 */

interface Option<V extends string = string> {
  value: V;
  label: string;
  description?: string;
}

type Values<T extends readonly Option[]> = [T[number]["value"], ...T[number]["value"][]];

/** The option values as a non-empty tuple, for z.enum(). */
export function optionValues<T extends readonly Option[]>(options: T): Values<T> {
  return options.map((option) => option.value) as Values<T>;
}

export function optionLabel<T extends readonly Option[]>(
  options: T,
  value: string | undefined,
): string | undefined {
  return options.find((option) => option.value === value)?.label;
}

export const schoolTypes = [
  { value: "preschool", label: "Pre-school / Crèche (up to KG 2)" },
  { value: "basic-jhs", label: "Basic & JHS (KG – JHS 3)" },
  { value: "primary", label: "Primary only" },
  { value: "jhs", label: "JHS only" },
  { value: "shs", label: "Senior High School" },
  { value: "basic-shs", label: "Basic to SHS (KG – SHS 3)" },
  { value: "international", label: "International school" },
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

export const studentBands = [
  { value: "under-200", label: "Under 200" },
  { value: "200-499", label: "200 – 499" },
  { value: "500-999", label: "500 – 999" },
  { value: "1000-1999", label: "1,000 – 1,999" },
  { value: "2000-plus", label: "2,000 or more" },
] as const satisfies readonly Option[];

export const campusCounts = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3-plus", label: "3 or more" },
] as const satisfies readonly Option[];

export const contactRoles = [
  { value: "head", label: "Head teacher / Principal" },
  { value: "proprietor", label: "Proprietor / Owner" },
  { value: "administrator", label: "Administrator" },
  { value: "bursar", label: "Bursar / Accountant" },
  { value: "teacher", label: "Teacher" },
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

export const planChoices = [
  { value: "term", label: "Term plan", description: "GH₵ 25 / student / term" },
  { value: "yearly", label: "Yearly plan", description: "GH₵ 65 / student / year" },
  { value: "unsure", label: "Not sure yet", description: "Help me choose" },
] as const satisfies readonly Option[];

export const currentSystems = [
  { value: "paper-excel", label: "Excel and paper registers" },
  { value: "other-software", label: "Another school software" },
  { value: "nothing", label: "Nothing yet" },
] as const satisfies readonly Option[];

// Relative labels on purpose: they never go out of date like "Term 2 (January 2027)".
export const startTerms = [
  { value: "asap", label: "As soon as possible" },
  { value: "next-term", label: "Next term" },
  { value: "term-after-next", label: "The term after next" },
  { value: "next-year", label: "Next academic year" },
] as const satisfies readonly Option[];

export const VISIT_REGION = "Greater Accra";

export const contactMethods = [
  { value: "phone", label: "Phone call", description: "We call you" },
  { value: "visit", label: "Visit our school", description: "Greater Accra only, for now" },
  { value: "online", label: "Online demo", description: "Google Meet or Zoom" },
] as const satisfies readonly Option[];

export const callTimes = [
  { value: "morning", label: "Morning (8am – 12pm)" },
  { value: "afternoon", label: "Afternoon (12pm – 4pm)" },
] as const satisfies readonly Option[];
