import type { Metadata } from "next";
import { Suspense } from "react";

import { CardPage } from "@/features/report-cards/card-page";

export const metadata: Metadata = { title: "Report card" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <CardPage id={id} />
    </Suspense>
  );
}
