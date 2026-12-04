import type { Metadata } from "next";
import { Suspense } from "react";

import { NewslettersPage } from "@/features/newsletters/newsletters-page";

export const metadata: Metadata = { title: "Newsletters" };

export default function Page() {
  return (
    <Suspense>
      <NewslettersPage />
    </Suspense>
  );
}
