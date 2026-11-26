import { z } from "zod";

import { optionalModules } from "@/config/modules";
import {
  addDays,
  isGhanaPhone,
  isWeekend,
  regions,
  todayInGhana,
  toE164GhanaPhone,
} from "@/lib/ghana";

import {
  callTimes,
  campusCounts,
  contactMethods,
  contactRoles,
  currentSystems,
  optionValues,
  planChoices,
  schoolTypes,
  startTerms,
  studentBands,
  VISIT_REGION,
} from "./options";

const MAX_DAYS_AHEAD = 90;
const optionalModuleIds = new Set(optionalModules.map((module) => module.id));

/** Required free text with exactly one message per problem (empty, too short, too long). */
const requiredText = (empty: string, max: number) =>
  z
    .string()
    .trim()
    .superRefine((value, context) => {
      if (value.length === 0) context.addIssue({ code: "custom", message: empty });
      else if (value.length < 2)
        context.addIssue({ code: "custom", message: "That looks too short." });
      else if (value.length > max) {
        context.addIssue({ code: "custom", message: `Use ${max} characters or fewer.` });
      }
    });

/** A select where "" means "not answered" (rendered as the placeholder option). */
const optionalChoice = <T extends [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal("")]).transform((value) => (value === "" ? undefined : value));

const webAddress = z
  .string()
  .trim()
  .max(200, "Use 200 characters or fewer.")
  .refine(
    (value) => value === "" || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(value),
    "Enter a web address, like accragrace.edu.gh",
  )
  .transform((value) => {
    if (value === "") return undefined;
    return /^https?:\/\//i.test(value) ? value : `https://${value}`;
  });

const preferredDate = z
  .string()
  .superRefine((value, context) => {
    if (value === "") return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      context.addIssue({ code: "custom", message: "Choose a date from the calendar." });
      return;
    }
    const today = todayInGhana();
    if (value < today) {
      context.addIssue({ code: "custom", message: "Choose today or a later date." });
    } else if (value > addDays(today, MAX_DAYS_AHEAD)) {
      context.addIssue({ code: "custom", message: "Choose a date in the next 3 months." });
    } else if (isWeekend(value)) {
      context.addIssue({
        code: "custom",
        message: "We call on working days — choose a date from Monday to Friday.",
      });
    }
  })
  .transform((value) => (value === "" ? undefined : value));

export const joinRequestSchema = z
  .object({
    // 1. About your school
    schoolName: requiredText("Enter your school’s name.", 120),
    schoolType: z.enum(optionValues(schoolTypes), { error: "Choose the type of school." }),
    region: z.enum(regions, { error: "Choose your region." }),
    city: requiredText("Enter your city or town.", 80),
    studentBand: z.enum(optionValues(studentBands), {
      error: "Choose how many students you have.",
    }),
    campuses: z.enum(optionValues(campusCounts)),
    website: webAddress,

    // 2. Contact person
    fullName: requiredText("Enter your full name.", 100),
    role: z.enum(optionValues(contactRoles), { error: "Choose your role." }),
    phone: z
      .string()
      .trim()
      .superRefine((value, context) => {
        if (value.length === 0) {
          context.addIssue({ code: "custom", message: "Enter a phone number we can call." });
        } else if (!isGhanaPhone(value)) {
          context.addIssue({
            code: "custom",
            message: "Enter a Ghana phone number, like 024 813 5520.",
          });
        }
      })
      .transform((value) => toE164GhanaPhone(value) ?? value),
    email: z
      .string()
      .trim()
      .min(1, "Enter your email address.")
      .toLowerCase()
      .pipe(z.email("Enter an email address like name@school.edu.gh.")),
    whatsapp: z.boolean(),

    // 3. What you need
    plan: z.enum(optionValues(planChoices), { error: "Choose a plan, or “Not sure yet”." }),
    modules: z.array(z.string()).transform((ids) => ids.filter((id) => optionalModuleIds.has(id))),
    currentSystem: optionalChoice(optionValues(currentSystems)),
    startTerm: optionalChoice(optionValues(startTerms)),

    // 4. Book a call or demo
    contactMethod: z.enum(optionValues(contactMethods), {
      error: "Choose how you’d like to talk to us.",
    }),
    preferredDate,
    preferredTime: z.enum(optionValues(callTimes)),
    notes: z.string().trim().max(1000, "Use 1,000 characters or fewer."),

    consent: z.boolean().refine((value) => value, "Please agree so our team can contact you."),
  })
  .superRefine((data, context) => {
    if (data.contactMethod === "visit" && data.region !== VISIT_REGION) {
      context.addIssue({
        code: "custom",
        path: ["contactMethod"],
        message:
          "School visits are only available in Greater Accra for now. Choose a call or an online demo.",
      });
    }
  });

/** What the form fields hold (strings and booleans). */
export type JoinRequestInput = z.input<typeof joinRequestSchema>;
/** Cleaned, normalised data after validation (E.164 phone, https:// website…). */
export type JoinRequest = z.output<typeof joinRequestSchema>;
export type JoinRequestField = keyof JoinRequestInput;

export const emptyJoinRequest: JoinRequestInput = {
  schoolName: "",
  schoolType: "" as JoinRequestInput["schoolType"],
  region: "" as JoinRequestInput["region"],
  city: "",
  studentBand: "" as JoinRequestInput["studentBand"],
  campuses: "1",
  website: "",
  fullName: "",
  role: "" as JoinRequestInput["role"],
  phone: "",
  email: "",
  whatsapp: true,
  plan: "" as JoinRequestInput["plan"],
  modules: [],
  currentSystem: "",
  startTerm: "",
  contactMethod: "phone",
  preferredDate: "",
  preferredTime: "morning",
  notes: "",
  consent: false,
};

/** Form steps — sections on desktop, one screen each on phones. */
export const joinSteps = [
  {
    title: "About your school",
    fields: ["schoolName", "schoolType", "region", "city", "studentBand", "campuses", "website"],
  },
  { title: "Contact person", fields: ["fullName", "role", "phone", "email", "whatsapp"] },
  { title: "What you need", fields: ["plan", "modules", "currentSystem", "startTerm"] },
  {
    title: "Book a call or demo",
    fields: ["contactMethod", "preferredDate", "preferredTime", "notes", "consent"],
  },
] as const satisfies readonly { title: string; fields: readonly JoinRequestField[] }[];

export const joinFieldOrder: readonly JoinRequestField[] = joinSteps.flatMap((step) => step.fields);

/** Index (0-based) of the step that holds a field. */
export function stepOfField(field: JoinRequestField): number {
  return joinSteps.findIndex((step) => (step.fields as readonly string[]).includes(field));
}

/** Human labels for the error summary. */
export const joinFieldLabels: Record<JoinRequestField, string> = {
  schoolName: "School name",
  schoolType: "School type",
  region: "Region",
  city: "City / town",
  studentBand: "Number of students",
  campuses: "Number of campuses",
  website: "School website",
  fullName: "Full name",
  role: "Your role",
  phone: "Phone number",
  email: "Email",
  whatsapp: "WhatsApp",
  plan: "Plan",
  modules: "Optional modules",
  currentSystem: "What you use today",
  startTerm: "When you’d like to start",
  contactMethod: "How we contact you",
  preferredDate: "Preferred date",
  preferredTime: "Preferred time",
  notes: "Anything else",
  consent: "Agreement to be contacted",
};
