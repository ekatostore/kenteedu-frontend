import type { Metadata } from "next";
import { Suspense } from "react";

import { VisitPage } from "@/features/health/visit-pages";

export const metadata: Metadata = { title: "Sick-bay visit" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <VisitPage id={id} />
    </Suspense>
  );
}
