import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportCardsPage } from "@/features/report-cards/report-cards-page";

export const metadata: Metadata = { title: "Report cards" };

export default function Page() {
  return (
    <Suspense>
      <ReportCardsPage />
    </Suspense>
  );
}
