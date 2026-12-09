import type { Metadata } from "next";
import { Suspense } from "react";

import { SenderIdsPage } from "@/features/sender-ids/sender-ids-page";

export const metadata: Metadata = { title: "SMS sender IDs" };

export default function Page() {
  return (
    <Suspense>
      <SenderIdsPage />
    </Suspense>
  );
}
