import { PageHero } from "@/components/layout/page-hero";
import { planList } from "@/config/pricing";
import { CheckItem } from "@/features/marketing/components/check-item";
import { PlanCard } from "@/features/marketing/components/plan-card";
import { PricingEstimator } from "@/features/marketing/components/pricing-estimator";
import { SectionHeading } from "@/features/marketing/components/section-heading";
import { includedInEveryPlan, pricingFaqs } from "@/features/marketing/content/pricing";
import { CtaBand } from "@/features/marketing/sections/cta-band";
import { Faq } from "@/features/marketing/sections/faq";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/lib/structured-data/json-ld";
import { pricingJsonLd } from "@/lib/structured-data/schemas";

export const metadata = buildMetadata({
  title: "Pricing",
  path: "/pricing",
  description:
    "Simple pricing per student: pay each term or once a year and save. No setup fee — onboarding, data import and training are included.",
});

export default function PricingPage() {
  return (
    <>
      <JsonLd data={pricingJsonLd()} />
      <PageHero
        eyebrow="Pricing"
        title="Simple pricing per student."
        lead="Pay each term, or once a year and save. No setup fee — onboarding is included."
      />

      <section aria-labelledby="plans-title" className="py-section">
        <div className="container-page flex flex-col gap-10">
          <SectionHeading
            id="plans-title"
            align="center"
            eyebrow="Plans"
            title="Same features. Choose how you pay."
          />
          <div className="mx-auto grid w-full max-w-4xl gap-5 md:grid-cols-2">
            {planList.map((plan) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </div>
        </div>
      </section>

      <section
        id="estimate"
        aria-labelledby="estimate-title"
        className="scroll-mt-24 bg-surface-muted py-section"
      >
        <div className="container-page flex flex-col gap-9">
          <SectionHeading
            id="estimate-title"
            eyebrow="Estimate"
            title="What would it cost your school?"
            lead="Enter your number of students to compare a year on each plan."
          />
          <PricingEstimator />
        </div>
      </section>

      <section aria-labelledby="included-title" className="py-section">
        <div className="container-page grid gap-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:items-start">
          <SectionHeading
            id="included-title"
            eyebrow="Included in both plans"
            title="Everything you need to get going."
          />
          <ul className="grid gap-4 text-body sm:grid-cols-2">
            {includedInEveryPlan.map((item) => (
              <CheckItem key={item} className="rounded-xl border border-line bg-surface-raised p-4">
                {item}
              </CheckItem>
            ))}
          </ul>
        </div>
      </section>

      <div className="bg-surface-muted">
        <Faq
          id="billing-faq"
          eyebrow="Billing"
          title="Questions about pricing"
          items={pricingFaqs}
        />
      </div>

      <div className="pt-16 md:pt-24">
        <CtaBand />
      </div>
    </>
  );
}
