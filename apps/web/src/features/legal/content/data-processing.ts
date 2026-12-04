import { siteConfig } from "@/config/site";

import type { LegalDocument } from "../types";

const { name } = siteConfig;
const { legalName } = siteConfig.company;
const { privacyEmail } = siteConfig.contact;

// TODO(legal): draft for review by Ghanaian counsel. Not legal advice; not yet in force.
export const dataProcessingTerms: LegalDocument = {
  slug: "data-processing",
  title: "Data processing terms",
  summary: `How ${legalName} processes your school’s records on the school’s behalf: what we may do with them, how we protect them, and what happens when you leave.`,
  status: "draft",
  lastUpdated: null,
  sections: [
    {
      id: "parties-and-roles",
      title: "Parties and roles",
      blocks: [
        `These terms form part of the agreement between the school and ${legalName} for ${name}. The school is the data controller for the records it keeps in the service. We are the data processor.`,
        "They apply in addition to our terms of service. If the two conflict on data protection, these terms apply.",
      ],
    },
    {
      id: "scope",
      title: "What we process",
      blocks: [
        "People whose data we process for the school:",
        {
          list: ["students and former students", "parents and guardians", "staff and governors"],
        },
        "Types of data, depending on the modules the school uses:",
        {
          list: [
            "names, photos, dates of birth, gender and identifiers such as admission numbers",
            "contact details and family relationships",
            "classes, timetables, attendance, assessments, results and report cards",
            "fees, invoices and payments",
            "messages and announcements",
            "where the school records them: health notes, special educational needs and discipline records",
          ],
        },
        "Health, special needs and discipline records are sensitive. Only staff the school chooses can see them.",
      ],
    },
    {
      id: "instructions",
      title: "Processing only on the school’s instructions",
      blocks: [
        "We process school records only to provide, support and secure the service, and as the school instructs through the service, its settings or in writing.",
        "We do not use school records for our own purposes, for advertising, or to train artificial intelligence models, and we never sell them.",
        "If we believe an instruction breaks the law, we will tell the school.",
      ],
    },
    {
      id: "confidentiality",
      title: "Confidentiality",
      blocks: [
        "Only our staff who need access to support the school can reach its records. They are bound by confidentiality, trained in data protection, and their access is logged.",
      ],
    },
    {
      id: "security-measures",
      title: "Security measures",
      blocks: [
        {
          list: [
            "a separate database for every school",
            "encryption of data in transit, and at rest [confirm]",
            "role-based access and sign-in protection, including one-time SMS codes",
            "an audit trail of changes to records",
            "daily backups, kept for [30 days] and tested regularly",
            "monitoring, security updates and staff training",
          ],
        },
      ],
    },
    {
      id: "sub-processors",
      title: "Sub-processors",
      blocks: [
        "We use the following providers to deliver the service. Each is bound by written terms that protect the data at least as well as these terms do.",
        {
          list: [
            "[Provider] — cloud hosting — [location]",
            "[Provider] — SMS delivery — [location]",
            "[Provider] — email delivery — [location]",
            "[Provider] — backups — [location]",
          ],
        },
        "We will tell the school at least [30 days] before adding or replacing a sub-processor. The school may object on reasonable data protection grounds.",
      ],
    },
    {
      id: "transfers",
      title: "Data outside Ghana",
      blocks: [
        "Where a sub-processor stores or processes school records outside Ghana, we make sure they remain protected to the standard Ghanaian law requires.",
      ],
    },
    {
      id: "breaches",
      title: "Data breaches",
      blocks: [
        "If we become aware of a breach affecting the school’s records, we will tell the school without undue delay and within [48 hours], with what we know, what we are doing about it, and the help the school needs to meet its own duties, including telling the Data Protection Commission and the people affected.",
      ],
    },
    {
      id: "assistance",
      title: "Helping the school",
      blocks: [
        "We help the school answer requests from people who want to see, correct or delete their records, mostly through the tools in the service. If a request comes to us directly, we pass it to the school and do not answer it ourselves unless the school asks us to.",
        "We also help the school with data protection checks and with questions from the Data Protection Commission.",
      ],
    },
    {
      id: "end-of-service",
      title: "When the school leaves",
      blocks: [
        "The school can export its records at any time. When the agreement ends, the school has [60 days] to export them. We then delete the school’s records from the live system, and from backups within a further [30 days], unless the law requires us to keep them.",
        "We will confirm deletion in writing if the school asks.",
      ],
    },
    {
      id: "audits",
      title: "Checks and audits",
      blocks: [
        "On reasonable notice, we will give the school the information it needs to show that these terms are being met. [Audit rights and frequency to be confirmed by counsel.]",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      blocks: [`Data protection questions: ${privacyEmail}.`],
    },
  ],
};
