import { z } from "zod";

export const findSchoolSchema = z.object({
  query: z.string().trim().min(2, "Enter your school’s address or name."),
});

export type FindSchoolInput = z.input<typeof findSchoolSchema>;
export type FindSchool = z.output<typeof findSchoolSchema>;
