import { z } from "zod";

/** "123 456" and "123456" are the same code. */
const code = z
  .string()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."));

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your work email.")
    .pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
  code,
});

export type SignInInput = z.input<typeof signInSchema>;
export type SignInValues = z.output<typeof signInSchema>;

export const MIN_PASSWORD = 10;

export const inviteSchema = z
  .object({
    full_name: z.string().trim().min(2, "Enter your full name."),
    password: z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`),
    confirm: z.string(),
    code,
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "The passwords don’t match.",
  });

export type InviteInput = z.input<typeof inviteSchema>;
export type InviteValues = z.output<typeof inviteSchema>;

/** A 2-step reset: confirm the password you have, then the new authenticator. */
export const resetSchema = z.object({
  password: z.string().min(1, "Enter your password."),
  code,
});

export type ResetInput = z.input<typeof resetSchema>;
export type ResetValues = z.output<typeof resetSchema>;
