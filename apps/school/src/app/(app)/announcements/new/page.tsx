import type { Metadata } from "next";
import { Suspense } from "react";

import { ComposePage } from "@/features/announcements/compose-page";

export const metadata: Metadata = { title: "New announcement" };

export default function Page() {
  return (
    <Suspense>
      <ComposePage />
    </Suspense>
  );
}
