import type { Metadata } from "next";
import { Suspense } from "react";

import { RenewPage } from "@/features/billing/renew-page";

export const metadata: Metadata = { title: "Renew or change plan" };

export default function Page() {
  return (
    <Suspense>
      <RenewPage />
    </Suspense>
  );
}
