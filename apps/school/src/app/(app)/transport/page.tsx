import type { Metadata } from "next";
import { Suspense } from "react";

import { TransportPage } from "@/features/transport/transport-page";

export const metadata: Metadata = { title: "Transport" };

export default function Page() {
  return (
    <Suspense>
      <TransportPage />
    </Suspense>
  );
}
