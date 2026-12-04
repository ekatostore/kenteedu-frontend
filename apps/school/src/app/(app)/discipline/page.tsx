import type { Metadata } from "next";
import { Suspense } from "react";

import { DisciplinePage } from "@/features/discipline/discipline-page";

export const metadata: Metadata = { title: "Discipline" };

export default function Page() {
  return (
    <Suspense>
      <DisciplinePage />
    </Suspense>
  );
}
