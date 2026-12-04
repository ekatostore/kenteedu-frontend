import type { Metadata } from "next";
import { Suspense } from "react";

import { ComposePage } from "@/features/announcements/compose-page";

export const metadata: Metadata = { title: "Edit announcement" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <ComposePage id={id} />
    </Suspense>
  );
}
