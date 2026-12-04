import type { Metadata } from "next";
import { Suspense } from "react";

import { DiscountsPage } from "@/features/fees/discounts-page";

export const metadata: Metadata = { title: "Discounts & scholarships" };

export default function Page() {
  return (
    <Suspense>
      <DiscountsPage />
    </Suspense>
  );
}
