import type { Metadata } from "next";
import { Suspense } from "react";

import { GradingPage } from "@/features/academic-setup/grading-page";

export const metadata: Metadata = { title: "Grading scales" };

export default function Page() {
  return (
    <Suspense>
      <GradingPage />
    </Suspense>
  );
}
