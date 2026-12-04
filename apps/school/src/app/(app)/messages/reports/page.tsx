import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportsPage } from "@/features/messages/reports-page";

export const metadata: Metadata = { title: "Reported messages · Messages" };

export default function Page() {
  return (
    <Suspense>
      <ReportsPage />
    </Suspense>
  );
}
