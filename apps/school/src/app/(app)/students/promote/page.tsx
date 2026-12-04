import type { Metadata } from "next";
import { Suspense } from "react";

import { PromotionPage } from "@/features/promotion/promotion-page";

export const metadata: Metadata = { title: "Promote students" };

export default function Page() {
  return (
    <Suspense>
      <PromotionPage />
    </Suspense>
  );
}
