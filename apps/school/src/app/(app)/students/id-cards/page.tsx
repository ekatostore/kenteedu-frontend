import type { Metadata } from "next";
import { Suspense } from "react";

import { IdCardsPage } from "@/features/id-cards/id-cards-page";

export const metadata: Metadata = { title: "Print ID cards" };

export default function Page() {
  return (
    <Suspense>
      <IdCardsPage />
    </Suspense>
  );
}
