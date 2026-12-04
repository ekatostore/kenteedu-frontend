import type { Metadata } from "next";
import { Suspense } from "react";

import { ImportPage } from "@/features/import/import-page";

export const metadata: Metadata = { title: "Import students" };

export default function Page() {
  return (
    <Suspense>
      <ImportPage />
    </Suspense>
  );
}
