import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";

import { PageHero } from "@/components/layout/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { CheckItem } from "@/features/marketing/components/check-item";
import { SectionHeading } from "@/features/marketing/components/section-heading";
import {
  dataOwnership,
  isolation,
  safeguards,
  type SecurityItem,
} from "@/features/marketing/content/security";
import { CtaBand } from "@/features/marketing/sections/cta-band";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Security & data",
  path: "/security",
  description:
    "Every school gets its own database, daily backups, a full audit trail and role-based access. Your school owns its data — we never sell it.",
});

function ItemGrid({ items, columns }: { items: readonly SecurityItem[]; columns: 2 | 3 }) {
  return (
    <Reveal
      as="ul"
      stagger
      className={columns === 3 ? "grid gap-4 md:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}
    >
      {items.map(({ icon: Icon, title, body }) => (
        <li
          key={title}
          className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-6"
        >
          <Icon aria-hidden="true" className="size-6 text-success" />
          <h3 className="font-sans text-title">{title}</h3>
          <p className="text-body-sm text-muted">{body}</p>
        </li>
      ))}
    </Reveal>
  );
}

export default function SecurityPage() {
  return (
    <>
      <PageHero
        eyebrow="Security & data"
        title="Your school’s records are safe with us."
        lead="Student records are sensitive. Here is exactly how we keep them private, backed up and under your control."
      />

      <section aria-labelledby="isolation-title" className="py-section">
        <div className="container-page flex flex-col gap-9">
          <SectionHeading
            id="isolation-title"
            eyebrow="Kept separate"
            title="Every school is fully isolated."
          />
          <ItemGrid items={isolation} columns={3} />
        </div>
      </section>

      <section aria-labelledby="safeguards-title" className="bg-surface-muted py-section">
        <div className="container-page grid gap-9 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:items-start">
          <SectionHeading
            id="safeguards-title"
            eyebrow="Safeguards"
            title="Protected at every step."
            lead="From signing in to backing up, security is built into how the system works."
          />
          <ItemGrid items={safeguards} columns={2} />
        </div>
      </section>

      <section aria-labelledby="ownership-title" className="py-section">
        <div className="container-page grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-6">
            <SectionHeading
              id="ownership-title"
              eyebrow="Your data"
              title="Your school owns its data."
            />
            <ul className="flex flex-col gap-3 text-body">
              {dataOwnership.map((point) => (
                <CheckItem key={point}>{point}</CheckItem>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-4 rounded-3xl border border-line bg-surface-raised p-7 sm:p-9">
            <h3 className="text-display-md">Data protection in Ghana</h3>
            {/* TODO(legal): confirm this wording and our registration status with counsel. */}
            <p className="text-body text-muted">
              We process personal data in line with Ghana’s Data Protection Act, 2012 (Act 843).
              Your school remains responsible for its students’ records; we process them only to
              provide the service, as set out in our data processing terms.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="outline">
                <Link href="/privacy">Privacy notice</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/data-processing">
                  Data processing terms
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="security-questions-title" className="pb-16 md:pb-24">
        <div className="container-page">
          <div className="flex flex-col gap-4 rounded-3xl bg-surface-muted p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
            <div className="flex flex-col gap-1.5">
              <h2 id="security-questions-title" className="text-display-md">
                Have a security question?
              </h2>
              <p className="text-body text-muted">
                Our team will answer questions from your board, proprietor or IT adviser.
              </p>
            </div>
            {/* TODO(copy): replace with a real security contact address. */}
            <p className="inline-flex items-center gap-2 text-body font-bold">
              <Mail aria-hidden="true" className="size-5 text-success" />
              {siteConfig.contact.email}
            </p>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
