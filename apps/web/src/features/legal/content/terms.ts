import { plans, TERMS_PER_YEAR } from "@/config/pricing";
import { siteConfig } from "@/config/site";

import type { LegalDocument } from "../types";

const { name } = siteConfig;
const { legalName } = siteConfig.company;
const { email, supportEmail } = siteConfig.contact;

// TODO(legal): draft for review by Ghanaian counsel. Not legal advice; not yet in force.
export const termsOfService: LegalDocument = {
  slug: "terms",
  title: "Terms of service",
  summary: `The agreement between your school and ${legalName} for using ${name}: subscriptions, fees, your data, and what each of us is responsible for.`,
  status: "draft",
  lastUpdated: null,
  sections: [
    {
      id: "about-these-terms",
      title: "About these terms",
      blocks: [
        `These terms are an agreement between ${legalName} (“we”, “us”) and the school or school owner that subscribes to ${name} (“the school”, “you”). By requesting an account, signing an order form or using the service, the school agrees to them.`,
        "The person accepting these terms confirms they have authority to do so for the school — for example as head teacher, proprietor or board member.",
        "If an order form signed with your school says something different from these terms, the order form applies.",
      ],
    },
    {
      id: "the-service",
      title: "The service",
      blocks: [
        `${name} is an online system for running a school: student and staff records, classes, attendance, exams and report cards, announcements and, if chosen, optional modules such as fees or transport.`,
        "Each school gets its own sign-in address and its own separate database. We set the school up, import existing records during onboarding, and train the school’s administrators.",
      ],
    },
    {
      id: "accounts",
      title: "Accounts and access",
      blocks: [
        "The school decides who gets an account — staff, parents, guardians and students — and what each person can see and do.",
        {
          list: [
            "Keep passwords private and do not share accounts.",
            "Remove access promptly when someone leaves the school.",
            `Tell us straight away at ${supportEmail} if you think an account has been misused.`,
          ],
        },
      ],
    },
    {
      id: "school-responsibilities",
      title: "The school’s responsibilities",
      blocks: [
        {
          list: [
            "Make sure the records you add are accurate and that you are allowed to collect them.",
            "Tell parents, guardians, students and staff how the school uses their data, as Ghanaian data protection law requires.",
            "Use the service only for lawful school purposes.",
            "Do not try to break, overload, copy or reverse-engineer the service, or reach another school’s data.",
          ],
        },
      ],
    },
    {
      id: "fees",
      title: "Subscriptions and fees",
      blocks: [
        `Fees are charged per enrolled student, in Ghana cedis. The Term plan is GH₵${plans.term.pricePerStudent} per student per term (billed at the start of each of the ${TERMS_PER_YEAR} terms). The Yearly plan is GH₵${plans.yearly.pricePerStudent} per student per academic year (billed once at the start of the year).`,
        "The number of students is counted at the start of each billing period. If enrolment grows during a period, we may invoice the difference.",
        "Invoices are due within [14 days]. Prices do not include taxes, which are added where the law requires.",
        "We may change prices for future billing periods. We will tell you at least [60 days] before a new price applies.",
      ],
    },
    {
      id: "late-payment",
      title: "Late payment and renewals",
      blocks: [
        "If a renewal is not paid, the school keeps full access during a grace period of [14 days] on the Term plan and [30 days] on the Yearly plan.",
        "After the grace period the school becomes read-only: nothing is deleted, and access returns as soon as the invoice is paid.",
      ],
    },
    {
      id: "your-data",
      title: "Your school’s data",
      blocks: [
        {
          summary: "Your school owns its data. We look after it for you and never sell it.",
        },
        "The school owns all the records it puts into the service. We use them only to provide the service, as described in our data processing terms, which form part of this agreement.",
        "You can export your records at any time from Settings.",
      ],
    },
    {
      id: "availability",
      title: "Availability and support",
      blocks: [
        "We aim to keep the service available at all times, except for planned maintenance, which we schedule outside school hours where we can and announce in advance.",
        `Support is available ${siteConfig.contact.hours} (Ghana time) by phone, WhatsApp and email. Yearly plan schools get priority support.`,
        "[Add any service level commitment agreed with counsel.]",
      ],
    },
    {
      id: "ending",
      title: "Ending the agreement",
      blocks: [
        "The school can stop at the end of any billing period by telling us in writing. Fees already paid are not refunded, except where the law requires.",
        "We may suspend or end access if the school seriously breaks these terms and does not fix the problem within [30 days] of our notice, or immediately if continuing would put other schools or people at risk.",
        "When the agreement ends, the school has [60 days] to export its data. After that we delete it, as set out in the data processing terms.",
      ],
    },
    {
      id: "liability",
      title: "Our responsibility to you",
      blocks: [
        "We provide the service with reasonable skill and care. Nothing in these terms limits responsibility that cannot be limited by law.",
        "[Limitation of liability wording, for example a cap of the fees paid in the previous 12 months, to be supplied by counsel.]",
      ],
    },
    {
      id: "changes",
      title: "Changes to these terms",
      blocks: [
        "We may update these terms. We will email the school’s administrators at least [30 days] before a significant change takes effect. If the school does not accept the change, it can stop at the end of the current billing period.",
      ],
    },
    {
      id: "law",
      title: "Governing law and disputes",
      blocks: [
        "These terms are governed by the laws of the Republic of Ghana.",
        "If there is a disagreement, we will first try to settle it by talking. If that fails, [dispute resolution process to be confirmed by counsel, e.g. mediation, then the courts of Ghana].",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      blocks: [`Questions about these terms: ${email}.`],
    },
  ],
};
