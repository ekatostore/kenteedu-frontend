import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { Reveal } from "@/components/motion/reveal";
import { ScrollProgressLine } from "@/components/motion/scroll-progress-line";

import { SectionHeading } from "../components/section-heading";
import { onboardingSteps } from "../content/home";

export function OnboardingSteps() {
  return (
    <section
      id="how-it-works"
      data-surface="dark"
      aria-labelledby="how-it-works-title"
      className="bg-ink py-section text-white"
    >
      <div className="container-page flex flex-col gap-12">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How onboarding works"
          title="We set everything up for you."
          lead="You don’t need an IT team. Tell us about your school and our onboarding team does the technical work."
        />

        <div className="relative">
          {/* Track behind the step numbers on wide screens; it fills as you scroll. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 right-[12.5%] left-[12.5%] hidden h-px bg-white/15 lg:block"
          >
            <ScrollProgressLine className="bg-accent" />
          </div>

          <Reveal
            as="ol"
            stagger
            className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8"
          >
            {onboardingSteps.map((step, index) => (
              <li key={step.title} className="relative flex flex-col gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex size-14 items-center justify-center rounded-full bg-accent font-display text-[1.625rem] font-semibold text-accent-foreground"
                >
                  {index + 1}
                </span>
                <h3 className="text-display-md">
                  <span className="sr-only">Step {index + 1}:</span> {step.title}
                </h3>
                <p className="text-body-sm text-on-dark">{step.body}</p>
              </li>
            ))}
          </Reveal>
        </div>

        <div>
          <Button asChild size="lg">
            <Link href={primaryCta.href}>
              Start your request
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
