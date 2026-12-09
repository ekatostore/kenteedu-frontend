export const endpoints = {
  onboarding: {
    createRequest: "v1/onboarding/requests/",
  },
  contact: {
    createMessage: "v1/contact/messages/",
  },
  schools: {
    lookup: "v1/schools/lookup/",
  },
} as const;
