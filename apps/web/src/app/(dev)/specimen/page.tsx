import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { KenteStripe } from "@repo/ui/kente-stripe";
import { Logo } from "@/components/brand/logo";
import { ProductPreview } from "@/components/brand/product-preview";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Disclosure } from "@repo/ui/disclosure";
import { isProduction } from "@/config/env";

import { SpecimenControls } from "./specimen-controls";

export const metadata: Metadata = {
  title: "Design system specimen",
  robots: { index: false, follow: false },
};

const swatches = [
  { name: "surface", hex: "#FBF6EA", className: "bg-surface" },
  { name: "surface-muted", hex: "#F3ECDA", className: "bg-surface-muted" },
  { name: "surface-raised", hex: "#FFFFFF", className: "bg-surface-raised" },
  { name: "brand", hex: "#123B2A", className: "bg-brand" },
  { name: "accent", hex: "#E3A72F", className: "bg-accent" },
  { name: "success", hex: "#1E6B43", className: "bg-success" },
  { name: "danger", hex: "#B23A2E", className: "bg-danger" },
  { name: "ink", hex: "#1E1D19", className: "bg-ink" },
  { name: "ink-deep", hex: "#16150F", className: "bg-ink-deep" },
  { name: "muted", hex: "#5C5747", className: "bg-muted" },
  { name: "line", hex: "#ECE2C8", className: "bg-line" },
  { name: "field", hex: "#D6CAAB", className: "bg-field" },
];

const typeScale = [
  { token: "display-2xl", sample: "Run your whole school from one place.", font: "display" },
  { token: "display-xl", sample: "Bring your school on board", font: "display" },
  { token: "display-lg", sample: "Less paperwork. More teaching.", font: "display" },
  { token: "display-md", sample: "Collect fees with Mobile Money", font: "display" },
  { token: "title", sample: "How long does it take to get started?", font: "sans" },
  {
    token: "lead",
    sample: "Tell us about your school. We’ll call you within one working day.",
    font: "body",
  },
  {
    token: "body",
    sample: "Teachers enter scores once. Positions and grades are produced for you.",
    font: "body",
  },
  {
    token: "body-sm",
    sample: "Every school gets a separate, encrypted database with daily backups.",
    font: "body",
  },
  { token: "label", sample: "Number of students", font: "sans" },
  { token: "caption", sample: "Fields marked * are required.", font: "sans" },
  { token: "eyebrow", sample: "WHY SCHOOLS CHOOSE US", font: "sans" },
] as const;

const typeClass: Record<(typeof typeScale)[number]["token"], string> = {
  "display-2xl": "text-display-2xl",
  "display-xl": "text-display-xl",
  "display-lg": "text-display-lg",
  "display-md": "text-display-md",
  title: "text-title",
  lead: "text-lead",
  body: "text-body",
  "body-sm": "text-body-sm",
  label: "text-label",
  caption: "text-caption",
  eyebrow: "text-eyebrow uppercase",
};

const fontNames = {
  display: "Bricolage Grotesque 600",
  body: "Plus Jakarta Sans",
  sans: "Plus Jakarta Sans",
} as const;
const fontClass = { display: "font-display", body: "font-body", sans: "font-sans" } as const;

// Ghanaian letters and the cedi sign. Any the font lacks are drawn in Noto Sans instead —
// check they still sit comfortably beside their neighbours.
const glyphTest =
  "Ɛ ɛ Ɔ ɔ Ŋ ŋ Ɖ ɖ Ƒ ƒ Ʋ ʋ Ɣ ɣ Ʒ ʒ · GH₵ 1,248.50 · Ɔsɛi Mensah · Èʋegbe · Dagbanli";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-line pt-10">
      <h2 className="text-display-md">{title}</h2>
      {children}
    </section>
  );
}

export default function SpecimenPage() {
  if (isProduction) notFound();

  return (
    <main className="container-page flex flex-col gap-12 py-12">
      <header className="flex flex-col gap-3">
        <p className="text-eyebrow text-success uppercase">Development only</p>
        <h1 className="text-display-xl">Design system specimen</h1>
        <p className="max-w-2xl text-lead text-muted">
          Every token and component in one place. This page returns 404 in production.
        </p>
      </header>

      <Section title="Glyph coverage">
        {(["display", "body", "sans"] as const).map((font) => (
          <div key={font} className="flex flex-col gap-1">
            <span className="text-caption text-muted">{fontNames[font]}</span>
            <p className={`${fontClass[font]} text-display-md`}>{glyphTest}</p>
          </div>
        ))}
        <p className="text-caption text-muted">
          Letters a font lacks fall back to Noto Sans, which downloads only when such a letter
          appears on the page.
        </p>
      </Section>

      <Section title="Colour">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {swatches.map((swatch) => (
            <li key={swatch.name} className="flex flex-col gap-2">
              <span className={`h-16 rounded-xl border border-line ${swatch.className}`} />
              <span className="text-label">{swatch.name}</span>
              <span className="text-caption text-muted tabular-nums">{swatch.hex}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type scale">
        <ul className="flex flex-col gap-6">
          {typeScale.map((item) => (
            <li key={item.token} className="flex flex-col gap-1">
              <span className="text-caption text-muted">
                {item.token} · {fontNames[item.font]}
              </span>
              <span className={`${typeClass[item.token]} ${fontClass[item.font]}`}>
                {item.sample}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Request to join</Button>
          <Button variant="brand">Request to join</Button>
          <Button variant="outline">Back to home</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="danger">Suspend school</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button loading loadingText="Sending…">
            Send request
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <div
          data-surface="dark"
          className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand p-6"
        >
          <Button size="lg">Request to join</Button>
          <Button size="lg" variant="outline-on-dark">
            See how it works
          </Button>
          <Button variant="ghost-on-dark">School sign in</Button>
        </div>
      </Section>

      <Section title="Badges and alerts">
        <div className="flex flex-wrap gap-2">
          <Badge>Reference REQ-2026-0148</Badge>
          <Badge tone="success">Confirmation sent</Badge>
          <Badge tone="warning">Pending</Badge>
          <Badge tone="danger">Overdue</Badge>
          <Badge tone="info">Demo booked</Badge>
          <Badge tone="accent">Save 13%</Badge>
          <Badge tone="brand">Yearly plan</Badge>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Alert tone="info" title="School accounts are created by our team">
            Request to join and we’ll set everything up.
          </Alert>
          <Alert tone="success" title="Request received">
            We’ll call you on Thursday morning.
          </Alert>
          <Alert tone="warning">Your free trial ends in 5 days.</Alert>
          <Alert tone="danger" title="We couldn’t send your request">
            Check your connection and try again.
          </Alert>
        </div>
      </Section>

      <Section title="Form controls">
        <SpecimenControls />
      </Section>

      <Section title="Disclosure (FAQ)">
        <div className="flex max-w-3xl flex-col gap-3">
          <Disclosure summary="How long does it take to get started?" open>
            After you request to join, we call you within one working day.
          </Disclosure>
          <Disclosure summary="Do parents need a smartphone?">
            No. Parents with a basic phone receive SMS alerts.
          </Disclosure>
        </div>
      </Section>

      <Section title="Brand">
        <div className="flex flex-wrap items-center gap-8">
          <Logo />
          <Logo size="sm" />
          <span className="rounded-xl bg-brand p-4">
            <Logo tone="onDark" />
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <KenteStripe size="lg" />
          <KenteStripe variant="alt" size="xl" />
        </div>
        <div className="rounded-3xl bg-brand p-8 md:p-12">
          <ProductPreview className="mx-auto max-w-xl" />
        </div>
      </Section>
    </main>
  );
}
