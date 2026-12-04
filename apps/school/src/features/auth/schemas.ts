import { z } from "zod";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

/** The left panel of the sign-in screens: the school behind this address (GET auth/school/). */
export const schoolBrandSchema = z.object({
  name: z.string(),
  slug: z.string(),
  initial: z.string(),
  address: z.string(),
  read_only: z.boolean(),
  logo_url: z.string().nullable(),
  motto: text,
  colours: z.object({ primary: text, accent: text }).nullable(),
});

export type SchoolBrand = z.infer<typeof schoolBrandSchema>;

export const twoStepStateSchema = z.object({
  enabled: z.boolean(),
  method: z.enum(["sms", "totp"]).nullable(),
  required: z.boolean(),
  required_reason: text,
  setup_required: z.boolean(),
  sms_to: z.string().nullable(),
  authenticator_ready: z.boolean(),
});

export type TwoStepState = z.infer<typeof twoStepStateSchema>;

const calendarSchema = z.object({
  year: z.object({ id: z.string(), name: z.string(), short_name: text }),
  term: z
    .object({ id: z.string(), name: z.string(), starts_on: z.string(), ends_on: z.string() })
    .nullable(),
  in_term: z.boolean(),
  on_mid_term_break: z.boolean(),
  week: z.number().nullable(),
  label: text,
});

export type SchoolCalendar = z.infer<typeof calendarSchema>;

export const billingNoticeSchema = z.object({
  kind: z.string(),
  title: z.string(),
  message: z.string(),
  action: text,
});

export type BillingNotice = z.infer<typeof billingNoticeSchema>;

/** GET me/ and the sign-in answer: everything the school app needs to draw itself. */
export const accountSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  display_title: text,
  initials: z.string(),
  email: text,
  phone: text,
  phone_display: text,
  role: z.object({
    key: z.string(),
    name: z.string(),
    data_scope: z.string(),
    kind: z.string(),
  }),
  /** {"students": ["view", "export"], …}: only modules that are on. */
  permissions: z.record(z.string(), z.array(z.string())),
  enabled_modules: z.array(z.string()),
  two_step: twoStepStateSchema,
  password_changed_at: z.string().nullable(),
  school: z.object({
    name: z.string(),
    slug: z.string(),
    address: z.string(),
    status: z.string(),
    read_only: z.boolean(),
  }),
  billing_notice: billingNoticeSchema.nullable(),
  setup: z.object({ launched: z.boolean(), required: z.boolean() }),
  calendar: calendarSchema.nullable(),
  /** Multi-Campus: the switcher's choices, whether they're limited, and what's chosen. */
  campuses: z
    .object({
      choices: z.array(z.object({ id: z.string(), name: z.string(), code: text })),
      limited: z.boolean(),
      current: text,
    })
    .nullish()
    .transform((value) => value ?? null),
  /** KenteEdu support signed in to look (view only): who, why and until when. */
  support: z
    .object({ staff_name: z.string(), reason: text, expires_at: z.string().nullable() })
    .nullish()
    .transform((value) => value ?? null),
});

export type Account = z.infer<typeof accountSchema>;

/** A code was sent: where to, and when another can be asked for. */
export const codeSentSchema = z.object({
  sent_to: text,
  expires_in_seconds: z.number().default(300),
  resend_after_seconds: z.number().default(30),
});

export type CodeSent = z.infer<typeof codeSentSchema>;

export const signedInSchema = z.object({
  status: z.literal("signed_in"),
  redirect_to: z.string(),
  account: accountSchema,
  csrf_token: z.string(),
});

export const challengeSchema = codeSentSchema.partial().extend({
  status: z.literal("two_step_required"),
  method: z.enum(["sms", "totp"]),
  alternatives: z.array(z.enum(["sms", "totp"])).default([]),
});

export type Challenge = z.infer<typeof challengeSchema>;

export const signInResultSchema = z.discriminatedUnion("status", [signedInSchema, challengeSchema]);

export type SignInResult = z.infer<typeof signInResultSchema>;
export type SignedIn = z.infer<typeof signedInSchema>;

/** "Your school is ready, Madam Owusu." (screen 09's left panel). */
export const invitationSchema = z.object({
  full_name: z.string(),
  email: text,
  phone: text,
  role: z.object({ key: z.string(), name: z.string() }),
  two_step_recommended: z.boolean(),
  two_step_required: z.boolean(),
  expires_at: z.string(),
  school: z.object({
    name: z.string(),
    sign_in_address: z.string(),
    plan: z
      .object({
        label: z.string(),
        price_per_student: z.union([z.string(), z.number()]).transform(String),
        per: z.string(),
        trial_ends_on: z.string().nullable(),
      })
      .nullable(),
  }),
});

export type Invitation = z.infer<typeof invitationSchema>;

/** The live checklist under a new password (screens 09, 10, 11). */
export const passwordCheckSchema = z.object({
  rules: z.array(z.object({ key: z.string(), label: z.string(), met: z.boolean() })),
  strength: z.number(),
  ok: z.boolean(),
});

export type PasswordCheck = z.infer<typeof passwordCheckSchema>;
