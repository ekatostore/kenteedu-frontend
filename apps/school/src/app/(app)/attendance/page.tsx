import type { Metadata } from "next";
import { Suspense } from "react";

import { RegisterPage } from "@/features/attendance/register-page";

export const metadata: Metadata = { title: "Attendance" };

export default function Page() {
  return (
    <Suspense>
      <RegisterPage />
    </Suspense>
  );
}
