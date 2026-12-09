import { brand } from "@repo/ui/brand";

import { env } from "./env";

export const siteConfig = {
  name: brand.name,
  tagline: "School management for Ghanaian schools",
  description:
    "Admissions, attendance, results, fees and parent communication in one simple system built for basic, JHS and SHS schools in Ghana.",
  url: env.NEXT_PUBLIC_SITE_URL,
  lang: brand.lang,
  locale: "en_GH",
  contact: {
    phone: "[Phone number]",
    whatsapp: "[WhatsApp number]",
    email: "[Onboarding email]",
    supportEmail: "[Support email]",
    privacyEmail: "[Privacy email]",
    address: "[Company address]",
    city: "Accra",
    hours: "Monday to Friday, 8am – 5pm",
  },
  company: {
    legalName: "[Company legal name]",
    registrationNumber: "[Registrar-General number]",
    dataProtectionRegistration: "[DPC registration number]",
  },
} as const;

export type SiteConfig = typeof siteConfig;
