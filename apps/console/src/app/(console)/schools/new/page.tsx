import type { Metadata } from "next";
import { Suspense } from "react";

import { CreateSchoolPage } from "@/features/schools/create-school-page";

export const metadata: Metadata = { title: "Create school" };

export default function Page() {
  return (
    <Suspense>
      <CreateSchoolPage />
    </Suspense>
  );
}
