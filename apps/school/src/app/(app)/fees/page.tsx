import type { Metadata } from "next";
import { Suspense } from "react";

import { FeesOverviewPage } from "@/features/fees/overview-page";

export const metadata: Metadata = { title: "Fees & payments" };

export default function Page() {
  return (
    <Suspense>
      <FeesOverviewPage />
    </Suspense>
  );
}
