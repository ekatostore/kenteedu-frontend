import type { Metadata } from "next";
import { Suspense } from "react";

import { StaffPage } from "@/features/staff/staff-page";

export const metadata: Metadata = { title: "Teachers & staff" };

export default function Page() {
  return (
    <Suspense>
      <StaffPage />
    </Suspense>
  );
}
