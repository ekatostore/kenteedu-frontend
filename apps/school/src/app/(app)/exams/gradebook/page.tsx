import type { Metadata } from "next";
import { Suspense } from "react";

import { GradebookPage } from "@/features/exams/gradebook-page";

export const metadata: Metadata = { title: "Gradebook" };

export default function Page() {
  return (
    <Suspense>
      <GradebookPage />
    </Suspense>
  );
}
