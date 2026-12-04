import type { Metadata } from "next";
import { Suspense } from "react";

import { ParentInvoicePage } from "@/features/fees/family-fees";

export const metadata: Metadata = { title: "Invoice" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <ParentInvoicePage id={id} />
    </Suspense>
  );
}
