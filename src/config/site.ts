import { env } from "./env";

/**
 * Brand and site configuration — the single source of truth for the product's
 * name, description and public contact details.
 *
 * TODO(brand): the product name and domain are not final. Change them here only;
 * every page, metadata entry and Open Graph image reads from this object.
 * TODO(copy): replace the bracketed contact placeholders with real details.
 * TODO(legal): fill in the company block before the legal pages are published.
 *
 * Bracketed values ("[Phone number]") are placeholders: they show on the page so they are
 * easy to spot, but they are never turned into links or structured data (see lib/contact.ts).
 */
export const siteConfig = {
  name: "KenteEdu",
  tagline: "School management for Ghanaian schools",
  description:
    "Admissions, attendance, results, fees and parent communication in one simple system built for basic, JHS and SHS schools in Ghana.",
  url: env.NEXT_PUBLIC_SITE_URL,
  lang: "en-GH",
  locale: "en_GH",
  contact: {
    phone: "0246064863",
    whatsapp: "0246064863",
    email: "info@kenteedu.com",
    supportEmail: "support@kenteedu.com",
    privacyEmail: "privacy@kenteedu.com",
    address: "Amasaman",
    city: "Accra",
    hours: "Monday to Friday, 8am – 5pm",
  },
  company: {
    legalName: "Kente Education Limited",
    registrationNumber: "[Registrar-General number]",
    /** Registration with Ghana's Data Protection Commission (required under Act 843). */
    dataProtectionRegistration: "[DPC registration number]",
  },
} as const;

export type SiteConfig = typeof siteConfig;
