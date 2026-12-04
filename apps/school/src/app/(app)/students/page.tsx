import type { Metadata } from "next";
import { Suspense } from "react";

import { StudentsPage } from "@/features/students/students-page";

export const metadata: Metadata = { title: "Students" };

export default function Page() {
  return (
    <Suspense>
      <StudentsPage />
    </Suspense>
  );
}
