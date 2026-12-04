/**
 * Django API endpoints, relative to NEXT_PUBLIC_API_URL.
 * Trailing slashes follow Django's APPEND_SLASH convention.
 *
 * onboarding and contact (Phase 1) and schools.lookup (Phase 3) are live on the platform
 * API. Signing in (Phase 4) only answers on a school's own address, so the school app
 * (apps/school) calls it, not this site.
 */
export const endpoints = {
  onboarding: {
    /** POST — "Request to join" form. Notifies the platform team. */
    createRequest: "v1/onboarding/requests/",
  },
  contact: {
    /** POST — message from the Contact page. Notifies the platform team. */
    createMessage: "v1/contact/messages/",
  },
  schools: {
    /** GET ?slug= (exact address) or ?q= (name search) — find a school for sign-in. */
    lookup: "v1/schools/lookup/",
  },
} as const;
