import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { coreModules, optionalModules } from "@/config/modules";

import { SectionHeading } from "../components/section-heading";

export function ModulesPreview() {
  return (
    <section id="modules" aria-labelledby="modules-title" className="bg-surface-muted py-section">
      <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col items-start gap-6">
          <SectionHeading
            id="modules-title"
            eyebrow="Modules"
            title="Start with the essentials. Add more when you’re ready."
            lead="Every school gets the core modules. Turn optional modules on or off at any time in Settings — your data is always kept."
          />
          <Button asChild variant="outline">
            <Link href="/modules">
              See what each module does
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-3">
            <h3 className="font-sans text-label tracking-[0.08em] text-muted uppercase">
              Included for every school
            </h3>
            <ul className="flex flex-wrap gap-2.5">
              {coreModules.map((module) => (
                <li
                  key={module.id}
                  className="rounded-lg border border-line bg-surface-raised px-3.5 py-2.5 text-body-sm font-semibold"
                >
                  {module.name}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-sans text-label tracking-[0.08em] text-muted uppercase">
              Switch on when you need them
            </h3>
            <ul className="flex flex-wrap gap-2.5">
              {optionalModules.map((module) => (
                <li
                  key={module.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent-line bg-accent-soft px-3.5 py-2.5 text-body-sm font-semibold text-accent-ink"
                >
                  <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
                  {module.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
