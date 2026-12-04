import type { Metadata } from "next";
import { Suspense } from "react";

import { NewVisitPage } from "@/features/health/visit-pages";

export const metadata: Metadata = { title: "Record a sick-bay visit" };

export default function Page() {
  return (
    <Suspense>
      <NewVisitPage />
    </Suspense>
  );
}
