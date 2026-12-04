import type { Metadata } from "next";
import { Suspense } from "react";

import { CreateSchoolPage } from "@/features/schools/create-school-page";

export const metadata: Metadata = { title: "Create school" };

export default function Page() {
  // ?request=<id> fills the form from a join request, which needs a Suspense boundary.
  return (
    <Suspense>
      <CreateSchoolPage />
    </Suspense>
  );
}
