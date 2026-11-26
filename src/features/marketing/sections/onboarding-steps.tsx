import { ArrowRight, Clock, Download } from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { cn } from "@/lib/utils";

import { CheckItem } from "../components/check-item";
import { SectionHeading } from "../components/section-heading";
import { onboardingChecklist, onboardingSteps } from "../content/home";

/**
 * "How onboarding works". Flat colours only (no gradients).
 * Wide screens: heading and the "have these ready" card on the left, the four steps as a
 * vertical timeline on the right. Phones: heading, steps, then the card.
 */
export function OnboardingSteps() {
  const lastStep = onboardingSteps.length - 1;

  return (
    <section
      id="how-it-works"
      data-surface="dark"
      aria-labelledby="how-it-works-title"
      className="bg-ink py-section text-white"
    >
      <div className="container-page grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1">
          <SectionHeading
            id="how-it-works-title"
            eyebrow="How onboarding works"
            title="We set everything up for you."
            lead="You don’t need an IT team. Tell us about your school and our onboarding team does the technical work."
          />
        </div>

        {/* Steps */}
        <Reveal
          as="ol"
          stagger
          className="flex flex-col lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          {onboardingSteps.map((step, index) => {
            const Icon = step.icon;
            const ours = step.who === "Our team";
            return (
              <li
                key={step.title}
                className={cn(
                  "relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-x-6",
                  index < lastStep && "pb-5",
                )}
              >
                {/* Line down to the next step's number */}
                {index < lastStep && (
                  <span
                    aria-hidden="true"
                    className="absolute top-12 bottom-0 left-6 w-0.5 -translate-x-1/2 bg-white/15 sm:top-14 sm:left-7"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="relative inline-flex size-12 items-center justify-center rounded-full bg-accent font-display text-title font-bold text-accent-foreground sm:size-14 sm:text-[1.375rem]"
                >
                  {index + 1}
                </span>

                <div className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-micro font-bold",
                          ours ? "bg-white text-ink" : "bg-accent text-accent-foreground",
                        )}
                      >
                        {ours ? "Our team" : "You"}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-caption text-on-dark">
                        <Clock aria-hidden="true" className="size-3.5" />
                        {step.duration}
                      </span>
                    </div>
                    <Icon aria-hidden="true" className="size-5 shrink-0 text-on-dark-muted" />
                  </div>
                  <h3 className="mt-3 text-display-md">
                    <span className="sr-only">Step {index + 1}:</span> {step.title}
                  </h3>
                  <p className="mt-1.5 text-body text-on-dark">{step.body}</p>
                </div>
              </li>
            );
          })}
        </Reveal>

        {/* What to have ready, and the two ways forward */}
        <div className="flex flex-col gap-6 rounded-3xl bg-surface p-6 text-ink sm:p-8 lg:col-start-1 lg:row-start-2 lg:self-start">
          <div className="flex flex-col gap-1.5">
            <h3 className="font-sans text-title">Have these ready for the call</h3>
            <p className="text-body-sm text-muted">
              Missing something? That’s fine — we’ll help you pull it together.
            </p>
          </div>
          <ul className="flex flex-col gap-3 text-body-sm">
            {onboardingChecklist.map((item) => (
              <CheckItem key={item}>{item}</CheckItem>
            ))}
          </ul>
          <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row lg:flex-col">
            <Button asChild size="lg">
              <Link href={primaryCta.href}>
                Start your request
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/#downloads">
                <Download aria-hidden="true" />
                Import template
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
