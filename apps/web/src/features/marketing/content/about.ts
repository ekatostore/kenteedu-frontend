import {
  HandHeart,
  Headset,
  LockKeyhole,
  MapPin,
  Smartphone,
  Sprout,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { siteConfig } from "@/config/site";

export interface AboutItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

/**
 * About page copy.
 * TODO(copy): replace the story with the founders' own words, and add the team once the
 * people and photos are confirmed. Keep every claim here something we can stand behind.
 */
export const aboutStory: readonly string[] = [
  "Running a school in Ghana means juggling a lot: class registers, Excel sheets for scores, receipt books for fees, and WhatsApp groups to reach parents. Head teachers and administrators spend evenings copying the same information from one place to another.",
  `We built ${siteConfig.name} to bring all of that into one simple system — designed around how schools here actually work: three terms a year, report cards parents can read, fees in cedis, and SMS for parents who don’t have smartphones.`,
  "We don’t just hand over software. We set your school up, bring in your existing records and train your staff, so you can start using it the same week.",
];

export const values: readonly AboutItem[] = [
  {
    icon: MapPin,
    title: "Made for schools here",
    body: "Terms, classes, report cards, cedis and SMS work the way Ghanaian basic, JHS and SHS schools expect.",
  },
  {
    icon: Smartphone,
    title: "Simple for everyone",
    body: "Teachers can take the register on a phone, and parents with a basic phone still get every alert.",
  },
  {
    icon: Wrench,
    title: "We do the setup",
    body: "Our team creates your school, imports your Excel sheets and trains your staff. No IT department needed.",
  },
  {
    icon: LockKeyhole,
    title: "Your data is yours",
    body: "Every school has its own separate database. We never sell data or use it for advertising.",
  },
];

export const commitments: readonly AboutItem[] = [
  {
    icon: Headset,
    title: "Real people to call",
    body: `Reach our team by phone, WhatsApp or email, ${siteConfig.contact.hours.toLowerCase()}.`,
  },
  {
    icon: Wallet,
    title: "Clear pricing",
    body: "One price per student, per term or per year. Onboarding and training are included.",
  },
  {
    icon: Sprout,
    title: "Grows with your school",
    body: "Start with the core modules and add fees, transport, hostel and more when you need them.",
  },
  {
    icon: HandHeart,
    title: "Visits in Greater Accra",
    body: "We visit schools in Greater Accra for onboarding, and support schools in every other region by phone and video.",
  },
];
