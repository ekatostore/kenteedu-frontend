import type { Metadata } from "next";
import { Suspense } from "react";

import { ApprovalPage } from "@/features/exams/approval-page";

export const metadata: Metadata = { title: "Results approval" };

export default function Page() {
  return (
    <Suspense>
      <ApprovalPage />
    </Suspense>
  );
}
