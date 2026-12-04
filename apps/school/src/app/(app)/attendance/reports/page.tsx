import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportsPage } from "@/features/attendance/reports-page";

export const metadata: Metadata = { title: "Attendance reports" };

export default function Page() {
  return (
    <Suspense>
      <ReportsPage />
    </Suspense>
  );
}
