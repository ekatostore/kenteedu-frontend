import type { JoinRequestInput } from "./schema";

type Prefill = Partial<Pick<JoinRequestInput, "plan" | "studentBand">>;

function bandFor(students: number): JoinRequestInput["studentBand"] {
  if (students < 200) return "under-200";
  if (students < 500) return "200-499";
  if (students < 1000) return "500-999";
  if (students < 2000) return "1000-1999";
  return "2000-plus";
}

/**
 * Reads ?plan= and ?students= from links on the pricing cards and the estimator,
 * e.g. /request-to-join?plan=yearly&students=650. Unknown values are ignored.
 */
export function readPrefill(search: string): Prefill {
  const params = new URLSearchParams(search);
  const prefill: Prefill = {};

  const plan = params.get("plan");
  if (plan === "term" || plan === "yearly") prefill.plan = plan;

  const students = Number.parseInt(params.get("students") ?? "", 10);
  if (Number.isFinite(students) && students > 0) prefill.studentBand = bandFor(students);

  return prefill;
}
