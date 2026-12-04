import type { Metadata } from "next";
import { Suspense } from "react";

import { CloseTermPage } from "@/features/academic-setup/close-term-page";

export const metadata: Metadata = { title: "Close term" };

export default function Page() {
  return (
    <Suspense>
      <CloseTermPage />
    </Suspense>
  );
}
