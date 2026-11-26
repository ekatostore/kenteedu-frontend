import { homeFaqs } from "@/features/marketing/content/faqs";
import { BeforeAfter } from "@/features/marketing/sections/before-after";
import { Benefits } from "@/features/marketing/sections/benefits";
import { CtaBand } from "@/features/marketing/sections/cta-band";
import { Downloads } from "@/features/marketing/sections/downloads";
import { Faq } from "@/features/marketing/sections/faq";
import { Hero } from "@/features/marketing/sections/hero";
import { ModulesPreview } from "@/features/marketing/sections/modules-preview";
import { OnboardingSteps } from "@/features/marketing/sections/onboarding-steps";
import { ParentMessages } from "@/features/marketing/sections/parent-messages";
import { PricingPlans } from "@/features/marketing/sections/pricing-plans";
import { ProductTour } from "@/features/marketing/sections/product-tour";
import { Roles } from "@/features/marketing/sections/roles";
import { Security } from "@/features/marketing/sections/security";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/lib/structured-data/json-ld";
import { homeJsonLd } from "@/lib/structured-data/schemas";

export const metadata = buildMetadata({
  path: "/",
  description:
    "Admissions, attendance, results, fees and parent communication in one simple system for basic, JHS and SHS schools in Ghana. We set everything up for you.",
});

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd(homeFaqs)} />
      <Hero />
      <Benefits />
      <BeforeAfter />
      <Roles />
      <ProductTour />
      <ParentMessages />
      <ModulesPreview />
      <OnboardingSteps />
      <Downloads />
      <Security />
      <PricingPlans />
      <Faq items={homeFaqs} />
      <CtaBand />
    </>
  );
}
