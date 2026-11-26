import type { Faq } from "./faqs";
import { homeFaqs } from "./faqs";

/** What every school gets on either plan. TODO(copy): confirm support hours and import scope. */
export const includedInEveryPlan = [
  "All 12 core modules",
  "Your own private database",
  "Free onboarding and staff training",
  "We import your Excel records for you",
  "Parent app, web access and SMS alerts",
  "Updates and new features at no extra cost",
] as const;

const [, , , renewal, switching] = homeFaqs;

/** Billing questions. TODO(copy): every answer below needs confirming before launch. */
export const pricingFaqs: readonly Faq[] = [
  {
    question: "How do you count students?",
    answer:
      "We count the students enrolled in your school at the start of each billing period. If more students join during a term, we add them to your next bill.",
  },
  {
    question: "Is there a setup fee?",
    answer: "No. Onboarding, data import and training for your staff are included in both plans.",
  },
  {
    question: "How do we pay?",
    answer:
      "We send an invoice at the start of each billing period. You can pay by Mobile Money or bank transfer.",
  },
  {
    question: "Do optional modules cost extra?",
    answer:
      "Tell us which optional modules you need when you request to join, and we’ll confirm the cost for your school during your call.",
  },
  ...(switching ? [switching] : []),
  ...(renewal ? [renewal] : []),
];
