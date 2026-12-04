import type { Metadata } from "next";
import { Suspense } from "react";

import { RecycleBinPage } from "@/features/settings/recycle-bin-page";

export const metadata: Metadata = { title: "Recycle bin · Settings" };

export default function Page() {
  return (
    <Suspense>
      <RecycleBinPage />
    </Suspense>
  );
}
