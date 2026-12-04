import type { Metadata } from "next";
import { Suspense } from "react";

import { SupportEnterPage } from "@/features/support/enter-page";

export const metadata: Metadata = { title: "KenteEdu support" };

export default function Page() {
  return (
    <Suspense>
      <SupportEnterPage />
    </Suspense>
  );
}
