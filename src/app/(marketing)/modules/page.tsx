import { CircleCheck, DatabaseZap, ToggleRight } from "lucide-react";

import { PageHero } from "@/components/layout/page-hero";
import { coreModules, optionalModules } from "@/config/modules";
import { ModuleCard } from "@/features/marketing/components/module-card";
import { SectionHeading } from "@/features/marketing/components/section-heading";
import { CtaBand } from "@/features/marketing/sections/cta-band";
import { buildMetadata } from "@/lib/seo";
import { Reveal } from "@/components/motion/reveal";

export const metadata = buildMetadata({
  title: "Modules",
  path: "/modules",
  description:
    "Students, attendance, exams, report cards, fees with Mobile Money, library, transport, hostel and more. Every school gets the core modules; switch on the rest when you need them.",
});

const howOptionalModulesWork = [
  {
    icon: ToggleRight,
    title: "Switch on in Settings",
    body: "Your admin turns optional modules on or off at any time — no reinstall, no waiting.",
  },
  {
    icon: DatabaseZap,
    title: "Your data is always kept",
    body: "Turn a module off and its records stay safe. Turn it back on and everything is still there.",
  },
  {
    icon: CircleCheck,
    title: "Set up with you",
    // TODO(copy): confirm whether optional modules cost extra, and say so here.
    body: "Tell us which modules you need when you request to join, and we’ll set them up during onboarding.",
  },
];

export default function ModulesPage() {
  return (
    <>
      <PageHero
        eyebrow="Modules"
        title="Everything your school runs on, in one place."
        lead={`${coreModules.length} core modules for every school, and ${optionalModules.length} more you can switch on when you’re ready.`}
      />

      <section aria-labelledby="core-title" className="py-section">
        <div className="container-page flex flex-col gap-9">
          <SectionHeading
            id="core-title"
            eyebrow="Included for every school"
            title="Core modules"
            lead="The essentials for running admissions, classes, attendance, results and communication."
          />
          <Reveal as="ul" stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {coreModules.map((module) => (
              <ModuleCard key={module.id} module={module} />
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="optional-title" className="bg-surface-muted py-section">
        <div className="container-page flex flex-col gap-9">
          <SectionHeading
            id="optional-title"
            eyebrow="Switch on when you need them"
            title="Optional modules"
            lead="Add fees, boarding, transport and more as your school needs them."
          />
          <Reveal as="ul" stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {optionalModules.map((module) => (
              <ModuleCard key={module.id} module={module} />
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="how-modules-title" className="py-section">
        <div className="container-page flex flex-col gap-9">
          <SectionHeading
            id="how-modules-title"
            eyebrow="How optional modules work"
            title="Start small. Grow at your pace."
          />
          <Reveal as="ul" stagger className="grid gap-5 md:grid-cols-3">
            {howOptionalModulesWork.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex flex-col gap-3">
                <Icon aria-hidden="true" className="size-7 text-success" />
                <h3 className="font-sans text-title">{title}</h3>
                <p className="text-body-sm text-muted">{body}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <CtaBand
        title="Tell us which modules you need."
        lead="Choose them on the request form — we’ll set everything up with you."
      />
    </>
  );
}
