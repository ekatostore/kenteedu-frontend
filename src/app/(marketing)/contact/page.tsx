import { Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { PageHero } from "@/components/layout/page-hero";
import { primaryCta, signInLink } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { ContactForm } from "@/features/contact/contact-form";
import { mailtoHref, phoneHref, whatsappHref } from "@/lib/contact";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/lib/structured-data/json-ld";
import { contactPageJsonLd } from "@/lib/structured-data/schemas";

export const metadata = buildMetadata({
  title: "Contact us",
  path: "/contact",
  description: `Call, WhatsApp or email the ${siteConfig.name} team about pricing, onboarding or your school’s account. We reply within one working day.`,
});

interface ContactMethod {
  icon: LucideIcon;
  label: string;
  value: string;
  /** null while the detail is a placeholder — shown as text, not a link. */
  href: string | null;
  note: string;
  external?: boolean;
}

function ContactMethodItem({ icon: Icon, label, value, href, note, external }: ContactMethod) {
  return (
    <li className="flex gap-4 rounded-2xl border border-line bg-surface-raised p-5">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="font-sans text-label text-ink-soft">{label}</h3>
        {href ? (
          <a
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="text-title font-bold break-words text-ink underline-offset-2 hover:underline"
          >
            {value}
            {external && (
              <>
                {" "}
                <span className="sr-only">(opens in a new tab)</span>
              </>
            )}
          </a>
        ) : (
          // TODO(copy): becomes a link automatically once the real detail is in siteConfig.
          <p className="text-title font-bold break-words text-ink">{value}</p>
        )}
        <p className="text-body-sm text-muted">{note}</p>
      </div>
    </li>
  );
}

export default function ContactPage() {
  const { phone, whatsapp, email, address, city, hours } = siteConfig.contact;

  const methods: ContactMethod[] = [
    {
      icon: Phone,
      label: "Call us",
      value: phone,
      href: phoneHref(phone),
      note: "Talk to our onboarding team.",
    },
    {
      icon: MessageCircle,
      label: "WhatsApp",
      value: whatsapp,
      href: whatsappHref(whatsapp, `Hello ${siteConfig.name} team,`),
      note: "Message us any time; we reply during working hours.",
      external: true,
    },
    {
      icon: Mail,
      label: "Email",
      value: email,
      href: mailtoHref(email),
      note: "Questions about pricing or getting started.",
    },
    {
      icon: MapPin,
      label: "Office",
      value: address,
      href: null,
      note: `${city}, Ghana. Visits by appointment.`,
    },
  ];

  return (
    <>
      <JsonLd data={contactPageJsonLd()} />
      <PageHero
        eyebrow="Contact us"
        title="We’re happy to help."
        lead="Questions about pricing, onboarding or your school’s account? Call, send a WhatsApp, or write to us below."
      />

      <div className="container-page grid items-start gap-10 pt-10 pb-16 md:pt-12 md:pb-24 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-14">
        <section aria-labelledby="contact-methods-title" className="flex flex-col gap-6">
          <h2 id="contact-methods-title" className="text-display-md">
            Talk to a person
          </h2>
          <ul className="flex flex-col gap-3">
            {methods.map((method) => (
              <ContactMethodItem key={method.label} {...method} />
            ))}
          </ul>
          <p className="flex items-center gap-2 text-body-sm text-muted">
            <Clock aria-hidden="true" className="size-4 shrink-0 text-success" />
            {hours} (Ghana time)
          </p>

          <div className="flex flex-col gap-2 rounded-2xl bg-surface-muted p-5 text-body-sm text-ink-soft">
            <h3 className="font-sans text-label text-ink">Already using {siteConfig.name}?</h3>
            <p>
              Parents, students and staff: your school office can reset passwords and correct
              records fastest. To sign in, go to{" "}
              <Link href={signInLink.href} className="font-semibold underline underline-offset-2">
                {signInLink.label}
              </Link>
              .
            </p>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl bg-surface-muted p-5 text-body-sm text-ink-soft">
            <h3 className="font-sans text-label text-ink">New to {siteConfig.name}?</h3>
            <p>
              <Link href={primaryCta.href} className="font-semibold underline underline-offset-2">
                {primaryCta.label}
              </Link>{" "}
              — tell us about your school and we’ll call you within one working day.
            </p>
          </div>
        </section>

        <ContactForm />
      </div>
    </>
  );
}
