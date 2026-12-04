import type { Metadata } from "next";
import { Suspense } from "react";

import { GuardiansPage } from "@/features/guardians/guardians-page";

export const metadata: Metadata = { title: "Parents & guardians" };

export default function Page() {
  return (
    <Suspense>
      <GuardiansPage />
    </Suspense>
  );
}
