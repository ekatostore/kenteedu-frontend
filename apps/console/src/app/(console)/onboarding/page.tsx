import type { Metadata } from "next";
import { Suspense } from "react";

import { RequestsPage } from "@/features/onboarding/requests-page";

export const metadata: Metadata = { title: "Onboarding requests" };

export default function Page() {
  return (
    <Suspense>
      <RequestsPage />
    </Suspense>
  );
}
