import type { Metadata } from "next";
import { Suspense } from "react";

import { GeneratePage } from "@/features/fees/generate-page";

export const metadata: Metadata = { title: "Generate term invoices" };

export default function Page() {
  return (
    <Suspense>
      <GeneratePage />
    </Suspense>
  );
}
