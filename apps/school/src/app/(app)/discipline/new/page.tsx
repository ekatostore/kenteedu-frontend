import type { Metadata } from "next";
import { Suspense } from "react";

import { NewIncidentPage } from "@/features/discipline/new-incident-page";

export const metadata: Metadata = { title: "Record an incident" };

export default function Page() {
  return (
    <Suspense>
      <NewIncidentPage />
    </Suspense>
  );
}
