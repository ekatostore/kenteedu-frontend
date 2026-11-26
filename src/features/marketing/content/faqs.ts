export interface Faq {
  question: string;
  answer: string;
}

/** Home page FAQ (from the design). TODO(copy): confirm timings and renewal policy. */
export const homeFaqs: readonly Faq[] = [
  {
    question: "How long does it take to get started?",
    answer:
      "After you request to join, we call you within one working day. Once you’re ready, we create your school in minutes and your admin finishes setup in about 10 minutes.",
  },
  {
    question: "Can we bring our existing student records?",
    answer:
      "Yes. Send us your Excel sheets and our team will import your students, guardians and staff for you during onboarding.",
  },
  {
    question: "Do parents need a smartphone?",
    answer:
      "No. Parents with a basic phone receive SMS alerts. Parents with a smartphone can also use the app or the website.",
  },
  {
    question: "What happens if we don’t renew on time?",
    answer:
      "You keep full access during a grace period. After that your school becomes read-only — nothing is deleted — until you renew.",
  },
  {
    question: "Can we switch between the Term and Yearly plans?",
    answer: "Yes. You can switch at the end of any billing period from Settings → Subscription.",
  },
];
