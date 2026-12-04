import { z } from "zod";

import { isGhanaPhone } from "./ghana";

const emailFormat = z.email();

export function isEmail(value: string): boolean {
  return emailFormat.safeParse(value).success;
}

/**
 * A required email address or Ghana phone number, with one clear message per problem.
 * Anything containing "@" is checked as an email; everything else as a phone number.
 */
export function emailOrGhanaPhone(emptyMessage = "Enter your email address or phone number.") {
  return z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (!value) {
        ctx.addIssue({ code: "custom", message: emptyMessage });
      } else if (value.includes("@")) {
        if (!isEmail(value)) {
          ctx.addIssue({
            code: "custom",
            message: "Enter an email address in the correct format, like name@example.com.",
          });
        }
      } else if (!isGhanaPhone(value)) {
        ctx.addIssue({
          code: "custom",
          message: "Enter an email address, or a Ghana phone number like 024 123 4567.",
        });
      }
    });
}
