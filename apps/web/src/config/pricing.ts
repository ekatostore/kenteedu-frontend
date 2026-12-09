export const TERMS_PER_YEAR = 3;

export type PlanId = "term" | "yearly";

export interface Plan {
  id: PlanId;
  name: string;
  pricePerStudent: number;
  period: "term" | "year";
  billing: string;
  perks: readonly string[];
  featured: boolean;
}

export const plans: Record<PlanId, Plan> = {
  term: {
    id: "term",
    name: "Term plan",
    pricePerStudent: 25,
    period: "term",
    billing: "Billed at the start of each term",
    perks: [
      "All core modules",
      "Optional modules on request",
      "10,000 SMS credits per term",
      "Free onboarding and training",
    ],
    featured: false,
  },
  yearly: {
    id: "yearly",
    name: "Yearly plan",
    pricePerStudent: 65,
    period: "year",
    billing: "Billed once at the start of the academic year",
    perks: [
      "Everything in the Term plan",
      "30,000 SMS credits per year",
      "30-day grace period",
      "Priority support",
    ],
    featured: true,
  },
};

export const planList: readonly Plan[] = [plans.term, plans.yearly];

export function yearlySaving(): number {
  return 1 - plans.yearly.pricePerStudent / (plans.term.pricePerStudent * TERMS_PER_YEAR);
}

export function annualCost(students: number): Record<PlanId, number> {
  return {
    term: students * plans.term.pricePerStudent * TERMS_PER_YEAR,
    yearly: students * plans.yearly.pricePerStudent,
  };
}
