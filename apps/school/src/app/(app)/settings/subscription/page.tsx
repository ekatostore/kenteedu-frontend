import type { Metadata } from "next";
import { Suspense } from "react";

import { SubscriptionPage } from "@/features/billing/subscription-page";

export const metadata: Metadata = { title: "Subscription · Settings" };

export default function Page() {
  return (
    <Suspense>
      <SubscriptionPage />
    </Suspense>
  );
}
