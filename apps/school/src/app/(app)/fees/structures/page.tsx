import type { Metadata } from "next";
import { Suspense } from "react";

import { StructuresPage } from "@/features/fees/structures-page";

export const metadata: Metadata = { title: "Fee structures" };

export default function Page() {
  return (
    <Suspense>
      <StructuresPage />
    </Suspense>
  );
}
