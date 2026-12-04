import type { Metadata } from "next";
import { Suspense } from "react";

import { NewsletterPage } from "@/features/newsletters/newsletter-page";

export const metadata: Metadata = { title: "New newsletter" };

export default function Page() {
  return (
    <Suspense>
      <NewsletterPage />
    </Suspense>
  );
}
