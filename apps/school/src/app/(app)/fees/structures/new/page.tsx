import type { Metadata } from "next";
import { Suspense } from "react";

import { StructureFormPage } from "@/features/fees/structure-form-page";

export const metadata: Metadata = { title: "New fee structure" };

export default function Page() {
  return (
    <Suspense>
      <StructureFormPage />
    </Suspense>
  );
}
