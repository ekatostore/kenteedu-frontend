import type { Metadata } from "next";
import { Suspense } from "react";

import { AssessmentsPage } from "@/features/exams/assessments-page";

export const metadata: Metadata = { title: "Exams & assessments" };

export default function Page() {
  return (
    <Suspense>
      <AssessmentsPage />
    </Suspense>
  );
}
