/** Every public page and its h1 — the single list the page, accessibility and layout specs use. */
export const publicPages = [
  { path: "/", heading: "Run your whole school from one place." },
  { path: "/modules", heading: "Everything your school runs on, in one place." },
  { path: "/pricing", heading: "Simple pricing per student." },
  { path: "/security", heading: "Your school’s records are safe with us." },
  { path: "/about", heading: "Built in Ghana, for Ghanaian schools." },
  { path: "/contact", heading: "We’re happy to help." },
  { path: "/request-to-join", heading: "Bring your school on board" },
  { path: "/sign-in", heading: "Sign in to your school" },
  { path: "/terms", heading: "Terms of service" },
  { path: "/privacy", heading: "Privacy notice" },
  { path: "/data-processing", heading: "Data processing terms" },
] as const;
