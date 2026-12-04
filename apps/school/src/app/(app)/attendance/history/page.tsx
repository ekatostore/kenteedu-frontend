import type { Metadata } from "next";
import { Suspense } from "react";

import { HistoryPage } from "@/features/attendance/history-page";

export const metadata: Metadata = { title: "Register history" };

export default function Page() {
  return (
    <Suspense>
      <HistoryPage />
    </Suspense>
  );
}
