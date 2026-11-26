import { siteConfig } from "@/config/site";

import type { LegalDocument } from "../types";

const { name } = siteConfig;
const { legalName, dataProtectionRegistration } = siteConfig.company;
const { privacyEmail, address } = siteConfig.contact;

// TODO(legal): draft for review by Ghanaian counsel. Not legal advice; not yet in force.
export const privacyNotice: LegalDocument = {
  slug: "privacy",
  title: "Privacy notice",
  summary: `How ${name} collects, uses and protects personal data — on this website and in the school system — and the rights you have under Ghana’s Data Protection Act, 2012 (Act 843).`,
  status: "draft",
  lastUpdated: null,
  sections: [
    {
      id: "who-we-are",
      title: "Who we are",
      blocks: [
        `${name} is a school management service provided by ${legalName}, a company registered in Ghana, of ${address}.`,
        `We are registered with the Data Protection Commission of Ghana as a data controller and processor (registration number ${dataProtectionRegistration}).`,
        `If you have a question about this notice or your personal data, contact our data protection lead at ${privacyEmail}.`,
      ],
    },
    {
      id: "our-role",
      title: "Our role: the school decides, we process",
      blocks: [
        {
          summary:
            "Your school is in charge of the records it keeps about students, parents and staff. We look after those records for the school.",
        },
        `For the records a school keeps in ${name} — students, guardians, staff, attendance, results, fees and messages — the school is the data controller. We act as its data processor: we process those records only on the school’s instructions and only to provide the service, as set out in our data processing terms.`,
        "If you are a parent, student or staff member and want to see, correct or delete records your school holds, contact the school first. We will help the school answer you.",
        "We are the data controller for the personal data described in the next section: people who visit this website, contact us, ask to join, or manage their school’s subscription.",
      ],
    },
    {
      id: "what-we-collect",
      title: "What we collect when we are the controller",
      blocks: [
        {
          list: [
            "Request to join: your name, role, phone number, email address, school details and the call time you prefer.",
            "Contact form and support: your name, contact details, school (if any) and what you tell us.",
            "Subscription and billing: the names and contact details of the people who manage the school’s account, invoices and payment records. We do not store full card or mobile money PINs.",
            "Sign-in and security: sign-in times, device and browser type, IP address and failed attempts, to keep accounts safe.",
            "This website: basic technical information such as pages visited and errors, kept in server logs.",
          ],
        },
      ],
    },
    {
      id: "how-we-use-it",
      title: "How and why we use it",
      blocks: [
        {
          list: [
            "To reply to you, arrange onboarding and set up your school — because you asked us to.",
            "To provide, bill for and support the service under our contract with the school.",
            "To keep the service secure, prevent fraud and fix problems — our legitimate interest in running a safe service.",
            "To meet legal duties, such as tax records and responding to lawful requests.",
            "To send occasional product news to school contacts, only if they agreed. You can opt out at any time.",
          ],
        },
        "We never sell personal data, and we never use school records for advertising.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies and similar technology",
      blocks: [
        "This website uses only what it needs to work. We do not use advertising or tracking cookies.",
        {
          list: [
            "Sign-in keeps a secure session cookie while you are signed in.",
            "Your browser may remember the school you last signed in to, so you do not have to search again. You can remove it with “Forget this school on this device”.",
            "Forms keep an unsent draft in your browser tab until you send them or close the tab.",
          ],
        },
        "[If analytics are added, describe them here and how to opt out.]",
      ],
    },
    {
      id: "sharing",
      title: "Who we share it with",
      blocks: [
        "We share personal data only with service providers who help us run the service, under contracts that require them to protect it:",
        {
          list: [
            "Cloud hosting for this website and the school system: [Hosting providers].",
            "SMS delivery for alerts and sign-in codes: [SMS provider].",
            "Email delivery: [Email provider].",
            "Payment processing: [Payment provider].",
          ],
        },
        "We may also share data when the law requires it, or to protect the safety of a person.",
      ],
    },
    {
      id: "international-transfers",
      title: "Data stored outside Ghana",
      blocks: [
        "Some of our providers store or process data outside Ghana. When they do, we make sure the data stays protected to the standard Ghanaian law requires, for example through contract terms.",
        "[Name the countries or regions where data is stored.]",
      ],
    },
    {
      id: "retention",
      title: "How long we keep it",
      blocks: [
        {
          list: [
            "Requests to join and enquiries: [24 months] after our last contact, unless your school becomes a customer.",
            "Subscription and billing records: as long as tax law requires, currently [6 years].",
            "Security logs: [12 months].",
            "School records: as the school instructs. When a school leaves, we return and then delete its data as set out in the data processing terms.",
          ],
        },
      ],
    },
    {
      id: "security",
      title: "How we protect it",
      blocks: [
        "Every school’s records are kept separate from every other school’s. Data is encrypted when it travels over the internet, access is limited by role, every change is recorded in an audit trail, and backups are taken daily.",
        "No system is perfectly secure. If a breach puts your data at risk, we will tell the affected school, and where required the Data Protection Commission, without undue delay.",
      ],
    },
    {
      id: "children",
      title: "Children’s data",
      blocks: [
        "Most students using the service are under 18. Schools add student records; children do not sign up themselves. We treat children’s data with extra care, collect only what schools need to run their work, and never use it for marketing.",
      ],
    },
    {
      id: "your-rights",
      title: "Your rights",
      blocks: [
        "Under the Data Protection Act, 2012 (Act 843) you can:",
        {
          list: [
            "ask whether we hold personal data about you and for a copy of it;",
            "ask us to correct data that is wrong or incomplete;",
            "ask us to delete data we no longer have a reason to keep;",
            "object to us using your data for direct marketing, or in other ways that cause you harm.",
          ],
        },
        `To use these rights, email ${privacyEmail}. We will reply within [21 days]. For records held by your school, we will pass your request to the school.`,
        "If you are not happy with our answer, you can complain to the Data Protection Commission of Ghana (dataprotection.org.gh).",
      ],
    },
    {
      id: "changes",
      title: "Changes to this notice",
      blocks: [
        "We will update this notice when our practices change. If a change is significant, we will tell school administrators by email before it takes effect. The date at the top shows when it was last updated.",
      ],
    },
  ],
};
