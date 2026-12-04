import type { Metadata } from "next";
import { Suspense } from "react";

import { InvoicesPage } from "@/features/billing/invoices-page";

export const metadata: Metadata = { title: "Invoices" };

export default function Page() {
  // The filters are read from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <InvoicesPage />
    </Suspense>
  );
}
