import type { Metadata } from "next";

import { PricingPage } from "@/features/billing/pricing-page";

export const metadata: Metadata = { title: "Plans & pricing" };

export default function Page() {
  return <PricingPage />;
}
