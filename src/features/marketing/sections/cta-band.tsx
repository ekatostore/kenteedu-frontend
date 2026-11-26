import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { KenteStripe } from "@/components/brand/kente-stripe";
import { Button } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { Reveal } from "@/components/motion/reveal";

export interface CtaBandProps {
  title?: string;
  lead?: string;
}

/** Closing call to action used at the bottom of marketing pages. */
export function CtaBand({
  title = "Ready to bring your school on board?",
  lead = "Tell us a little about your school and we’ll take it from there.",
}: CtaBandProps) {
  return (
    <section aria-labelledby="cta-title" className="pb-16 md:pb-24">
      <div className="container-page">
        <Reveal>
          <div data-surface="dark" className="overflow-hidden rounded-4xl bg-brand text-white">
            <KenteStripe size="lg" />
            <div className="flex flex-col gap-7 px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between md:px-14 md:py-14">
              <div className="flex max-w-2xl flex-col gap-3">
                <h2 id="cta-title" className="text-display-lg">
                  {title}
                </h2>
                <p className="text-lead text-on-dark">{lead}</p>
              </div>
              <Button asChild size="lg" className="self-start md:self-auto">
                <Link href={primaryCta.href}>
                  {primaryCta.label}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
