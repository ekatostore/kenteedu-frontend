import type { Metadata } from "next";
import { Suspense } from "react";

import { SchoolsPage } from "@/features/schools/schools-page";

export const metadata: Metadata = { title: "Schools" };

export default function Page() {
  return (
    <Suspense>
      <SchoolsPage />
    </Suspense>
  );
}
