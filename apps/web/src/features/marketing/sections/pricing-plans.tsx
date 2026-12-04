import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { planList } from "@/config/pricing";
import { Reveal } from "@/components/motion/reveal";

import { PlanCard } from "../components/plan-card";
import { SectionHeading } from "../components/section-heading";

export function PricingPlans() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="bg-surface-muted py-section">
      <div className="container-page flex flex-col gap-10">
        <SectionHeading
          id="pricing-title"
          align="center"
          eyebrow="Pricing"
          title="Simple pricing per student."
          lead="Pay each term, or once a year and save. No setup fee — onboarding is included."
        />

        <Reveal stagger className="mx-auto grid w-full max-w-4xl gap-5 md:grid-cols-2">
          {planList.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </Reveal>

        <p className="text-center">
          <Link
            href="/pricing#estimate"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-body font-bold text-success underline decoration-2 underline-offset-4 hover:text-success-ink"
          >
            Estimate the cost for your school
            <ArrowRight aria-hidden="true" className="size-4.5" />
          </Link>
        </p>
      </div>
    </section>
  );
}
