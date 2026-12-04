import type { Metadata } from "next";
import { Suspense } from "react";

import { RecordPaymentPage } from "@/features/fees/record-payment-page";

export const metadata: Metadata = { title: "Record a payment" };

export default function Page() {
  return (
    <Suspense>
      <RecordPaymentPage />
    </Suspense>
  );
}
