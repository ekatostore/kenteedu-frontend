import type { Metadata } from "next";
import { Suspense } from "react";

import { NewStudentPage } from "@/features/students/student-form-page";

export const metadata: Metadata = { title: "New student enrollment" };

export default function Page() {
  return (
    <Suspense>
      <NewStudentPage />
    </Suspense>
  );
}
