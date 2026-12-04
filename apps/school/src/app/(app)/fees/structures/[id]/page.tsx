import type { Metadata } from "next";
import { Suspense } from "react";

import { StructureFormPage } from "@/features/fees/structure-form-page";

export const metadata: Metadata = { title: "Fee structure" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <StructureFormPage id={id} />
    </Suspense>
  );
}
