import type { Metadata } from "next";
import { Suspense } from "react";

import { SchoolsPage } from "@/features/schools/schools-page";

export const metadata: Metadata = { title: "Schools" };

export default function Page() {
  // The filters are read from the address, which needs a Suspense boundary.
  return (
    <Suspense>
      <SchoolsPage />
    </Suspense>
  );
}
