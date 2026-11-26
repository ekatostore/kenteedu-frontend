import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { PageHero } from "@/components/layout/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { SectionHeading } from "@/features/marketing/components/section-heading";
import {
  aboutStory,
  commitments,
  values,
  type AboutItem,
} from "@/features/marketing/content/about";
import { CtaBand } from "@/features/marketing/sections/cta-band";
import { JsonLd } from "@/lib/structured-data/json-ld";
import { aboutPageJsonLd } from "@/lib/structured-data/schemas";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "About us",
  path: "/about",
  description: `${siteConfig.name} is built in Ghana for Ghanaian schools: one simple system for records, attendance, results, fees and parents — and a team that sets it up for you.`,
});

function ItemList({ items }: { items: readonly AboutItem[] }) {
  return (
    <Reveal as="ul" stagger className="grid gap-4 sm:grid-cols-2">
      {items.map(({ icon: Icon, title, body }) => (
        <li
          key={title}
          className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-6"
        >
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <h3 className="font-sans text-title">{title}</h3>
          <p className="text-body-sm text-muted">{body}</p>
        </li>
      ))}
    </Reveal>
  );
}

export default function AboutPage() {
  return (
    <>
      <JsonLd data={aboutPageJsonLd()} />
      <PageHero
        eyebrow="About us"
        title="Built in Ghana, for Ghanaian schools."
        lead={`${siteConfig.name} brings everything a school runs on into one place — and our team sets it up for you.`}
      />

      <section aria-labelledby="story-title" className="py-section">
        <div className="container-page grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-14">
          <SectionHeading id="story-title" eyebrow="Why we exist" title="Why we built it." />
          <div className="flex max-w-[44rem] flex-col gap-5 text-lead text-ink-soft">
            {aboutStory.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="values-title" className="bg-surface-muted py-section">
        <div className="container-page flex flex-col gap-9">
          <SectionHeading
            id="values-title"
            eyebrow="What we believe"
            title="Four things we won’t compromise on."
          />
          <ItemList items={values} />
        </div>
      </section>

      <section aria-labelledby="commitments-title" className="py-section">
        <div className="container-page grid gap-9 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col gap-6">
            <SectionHeading
              id="commitments-title"
              eyebrow="Working with us"
              title="What schools can count on."
              lead={`We’re based in ${siteConfig.contact.city} and work with basic, JHS and SHS schools.`}
            />
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/contact">
                  Contact us
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/security">How we protect your data</Link>
              </Button>
            </div>
          </div>
          <ItemList items={commitments} />
        </div>
      </section>

      <CtaBand />
    </>
  );
}
