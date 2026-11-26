import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { KenteStripe } from "@/components/brand/kente-stripe";
import { ProductPreview } from "@/components/brand/product-preview";
import { Button } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { Parallax } from "@/components/motion/parallax";

import { CheckItem } from "../components/check-item";
import { heroHighlights } from "../content/home";

/**
 * Home hero on the brand surface. The H1 renders immediately (it's the LCP element);
 * the product preview is decorative and hidden on phones, as in the mobile design.
 */
export function Hero() {
  return (
    <section data-surface="dark" aria-labelledby="hero-title" className="bg-brand text-white">
      <div className="container-page grid items-center gap-12 pt-8 pb-16 md:pt-12 md:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="flex flex-col gap-6">
          <p className="text-eyebrow text-accent uppercase">{siteConfig.tagline}</p>
          <h1 id="hero-title" className="text-display-2xl">
            Run your whole school from one place.
          </h1>
          <p className="max-w-xl text-lead text-on-dark">
            Admissions, attendance, results, fees and parent communication — in one simple system
            built for basic, JHS and SHS schools.
          </p>

          <div className="flex flex-col gap-3 xs:flex-row xs:flex-wrap">
            <Button asChild size="lg">
              <Link href={primaryCta.href}>
                {primaryCta.label}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline-on-dark">
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-body-sm text-on-dark-muted">
            {heroHighlights.map((highlight) => (
              <CheckItem key={highlight} iconClassName="text-accent">
                {highlight}
              </CheckItem>
            ))}
          </ul>
        </div>

        <Parallax className="hidden md:block">
          <ProductPreview className="mx-auto max-w-xl lg:max-w-none" />
        </Parallax>
      </div>
      <KenteStripe variant="alt" size="xl" />
    </section>
  );
}
