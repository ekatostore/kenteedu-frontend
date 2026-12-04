import type { Metadata } from "next";
import { Suspense } from "react";

import { RequestsPage } from "@/features/onboarding/requests-page";

export const metadata: Metadata = { title: "Onboarding requests" };

export default function Page() {
  // The filters are read from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <RequestsPage />
    </Suspense>
  );
}
