import { brand } from "@repo/ui/brand";

import { env } from "./env";

/**
 * Brand and site configuration — the single source of truth for the product's
 * name, description and public contact details.
 *
 * TODO(brand): the product name and domain are not final. The name lives in
 * packages/ui/src/lib/brand.ts (the console uses it too); every page, metadata entry and
 * Open Graph image reads it through this object.
 * TODO(copy): replace the bracketed contact placeholders with real details.
 * TODO(legal): fill in the company block before the legal pages are published.
 *
 * Bracketed values ("[Phone number]") are placeholders: they show on the page so they are
 * easy to spot, but they are never turned into links or structured data (see lib/contact.ts).
 */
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
    /** Registration with Ghana's Data Protection Commission (required under Act 843). */
    dataProtectionRegistration: "[DPC registration number]",
  },
} as const;

export type SiteConfig = typeof siteConfig;
