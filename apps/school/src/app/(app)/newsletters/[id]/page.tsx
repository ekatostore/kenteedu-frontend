import type { Metadata } from "next";
import { Suspense } from "react";

import { NewsletterPage } from "@/features/newsletters/newsletter-page";

export const metadata: Metadata = { title: "Newsletter" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <NewsletterPage id={id} />
    </Suspense>
  );
}
