import { z } from "zod";

import { isGhanaPhone } from "@/lib/ghana";
import { emailOrGhanaPhone } from "@/lib/validation";

const identifier = emailOrGhanaPhone();

const ghanaPhone = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (!value) {
      ctx.addIssue({ code: "custom", message: "Enter the phone number your school has for you." });
    } else if (!isGhanaPhone(value)) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a Ghana phone number, like 024 123 4567.",
      });
    }
  });

export const findSchoolSchema = z.object({
  query: z.string().trim().min(2, "Enter your school’s address or name."),
});

export const passwordSignInSchema = z.object({
  identifier,
  // Not trimmed: spaces can be part of a password.
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});

export const codeRequestSchema = z.object({ phone: ghanaPhone });

export const codeVerifySchema = z.object({
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code from the SMS.")),
});

export const forgotPasswordSchema = z.object({ identifier });

export type FindSchoolInput = z.input<typeof findSchoolSchema>;
export type FindSchool = z.output<typeof findSchoolSchema>;
export type PasswordSignInInput = z.input<typeof passwordSignInSchema>;
export type PasswordSignIn = z.output<typeof passwordSignInSchema>;
export type CodeRequestInput = z.input<typeof codeRequestSchema>;
export type CodeRequest = z.output<typeof codeRequestSchema>;
export type CodeVerifyInput = z.input<typeof codeVerifySchema>;
export type CodeVerify = z.output<typeof codeVerifySchema>;
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
export type ForgotPassword = z.output<typeof forgotPasswordSchema>;
