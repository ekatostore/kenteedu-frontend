import { z } from "zod";

/** Step 1 of sign-in: the school's address or name. Signing in itself is in the school app. */
export const findSchoolSchema = z.object({
  query: z.string().trim().min(2, "Enter your school’s address or name."),
});

export type FindSchoolInput = z.input<typeof findSchoolSchema>;
export type FindSchool = z.output<typeof findSchoolSchema>;
