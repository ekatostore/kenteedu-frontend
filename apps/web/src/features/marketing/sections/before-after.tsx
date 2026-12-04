import { ArrowRight, Check, X } from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { siteConfig } from "@/config/site";

import { SectionHeading } from "../components/section-heading";
import { beforeAfterRows } from "../content/before-after";

const afterLabel = `With ${siteConfig.name}`;

/** "Before and after": how everyday school jobs change. */
export function BeforeAfter() {
  return (
    <section
      id="before-after"
      aria-labelledby="before-after-title"
      className="bg-surface-muted py-section"
    >
      <div className="container-page flex flex-col gap-10">
        <SectionHeading
          id="before-after-title"
          align="center"
          eyebrow="Before and after"
          title="From paper and WhatsApp groups to one simple system."
          lead="What changes in an ordinary school week."
        />

        <div className="flex flex-col gap-4">
          {/* Column headings (wide screens; on phones each card labels itself) */}
          <div
            aria-hidden="true"
            className="hidden grid-cols-[13rem_minmax(0,1fr)_minmax(0,1fr)] gap-5 px-1 lg:grid"
          >
            <span />
            <span className="inline-flex items-center gap-2 text-eyebrow text-muted uppercase">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-danger-soft text-danger-ink">
                <X className="size-3" strokeWidth={3} />
              </span>
              Before
            </span>
            <span className="inline-flex items-center gap-2 text-eyebrow text-success uppercase">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-success text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
              {afterLabel}
            </span>
          </div>

          <Reveal as="ul" stagger className="flex flex-col gap-4">
            {beforeAfterRows.map((row) => {
              const Icon = row.icon;
              return (
                <li
                  key={row.task}
                  className="grid gap-3 rounded-3xl bg-surface-raised p-3 ring-1 ring-line lg:grid-cols-[13rem_minmax(0,1fr)_minmax(0,1fr)] lg:gap-5 lg:bg-transparent lg:p-0 lg:ring-0"
                >
                  <h3 className="flex items-center gap-3 px-2 pt-2 font-sans text-title lg:px-1 lg:pt-0">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-accent">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    {row.task}
                  </h3>

                  <div className="flex gap-3 rounded-2xl border border-dashed border-field bg-surface p-4 text-body-sm text-muted sm:p-5">
                    <X
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-danger"
                      strokeWidth={3}
                    />
                    <p>
                      <span className="mb-1 block text-micro font-bold tracking-wide text-muted uppercase lg:sr-only">
                        Before
                      </span>
                      {row.before}
                    </p>
                  </div>

                  <div className="relative flex gap-3 rounded-2xl bg-surface-raised p-4 text-body-sm text-ink shadow-[0_14px_30px_-20px_rgb(30_29_25/0.45)] ring-1 ring-line sm:p-5">
                    {/* Arrow between the two cards (wide screens) */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 -left-[1.4rem] hidden size-8 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md ring-4 ring-surface-muted lg:inline-flex"
                    >
                      <ArrowRight className="size-4" />
                    </span>
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-success"
                      strokeWidth={3}
                    />
                    <p>
                      <span className="mb-1 block text-micro font-bold tracking-wide text-success uppercase lg:sr-only">
                        {afterLabel}
                      </span>
                      {row.after}
                    </p>
                  </div>
                </li>
              );
            })}
          </Reveal>
        </div>

        <p className="text-center">
          <Link
            href="/#tour"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-body font-bold text-success underline decoration-2 underline-offset-4 hover:text-success-ink"
          >
            See it in action
            <ArrowRight aria-hidden="true" className="size-4.5" />
          </Link>
        </p>
      </div>
    </section>
  );
}
