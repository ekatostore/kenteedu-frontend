import { KenteStripe } from "@/components/brand/kente-stripe";
import { siteConfig } from "@/config/site";

const steps = [
  { title: "We review your request", body: "Our team is notified straight away." },
  { title: "We call you", body: "Within one working day, at the time you chose." },
  { title: "We set up your school", body: "Your own account and secure database." },
  { title: "Your admin is invited", body: "They finish setup in about 10 minutes." },
];

/** Sidebar next to the form (below it on phones). */
export function WhatHappensNext() {
  return (
    <div className="flex flex-col gap-4.5">
      <section
        data-surface="dark"
        aria-labelledby="next-title"
        className="overflow-hidden rounded-2xl bg-ink text-white"
      >
        <div className="flex flex-col gap-4.5 p-7">
          <h2 id="next-title" className="text-display-md">
            What happens next
          </h2>
          <ol className="flex flex-col gap-4">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-caption font-extrabold text-accent-foreground"
                >
                  {index + 1}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-bold">{step.title}</span>
                  <span className="text-body-sm text-on-dark-muted">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <KenteStripe variant="alt" size="md" />
      </section>

      <section
        aria-labelledby="talk-title"
        className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface-raised p-6"
      >
        <h2 id="talk-title" className="font-sans text-body font-bold">
          Prefer to talk now?
        </h2>
        <p className="text-body-sm text-muted">
          Call or WhatsApp our onboarding team, {siteConfig.contact.hours}.
        </p>
        {/* TODO(copy): real onboarding phone number and email, as tel: and mailto: links. */}
        <p className="font-display text-display-md">{siteConfig.contact.phone}</p>
        <p className="text-body-sm text-muted">{siteConfig.contact.email}</p>
      </section>
    </div>
  );
}
