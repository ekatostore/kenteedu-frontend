/**
 * Django API endpoints, relative to NEXT_PUBLIC_API_URL.
 * Trailing slashes follow Django's APPEND_SLASH convention.
 *
 * TODO(backend): confirm every path with the Django API before wiring up.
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
  auth: {
    /** POST — email or phone + password. Served from the school's own address later. */
    signIn: "v1/auth/sign-in/",
    /** POST — send a one-time sign-in code by SMS. */
    requestOtp: "v1/auth/otp/",
    /** POST — check the one-time code and start a session. */
    verifyOtp: "v1/auth/otp/verify/",
    /** POST — email a reset link or text a reset code. Always answers 202. */
    passwordReset: "v1/auth/password-reset/",
  },
} as const;
