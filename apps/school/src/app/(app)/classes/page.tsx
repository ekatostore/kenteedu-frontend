import type { Metadata } from "next";
import { Suspense } from "react";

import { ClassesPage } from "@/features/classes/classes-page";

export const metadata: Metadata = { title: "Classes & sections" };

export default function Page() {
  return (
    <Suspense>
      <ClassesPage />
    </Suspense>
  );
}
