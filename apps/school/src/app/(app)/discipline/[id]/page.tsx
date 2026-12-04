import type { Metadata } from "next";
import { Suspense } from "react";

import { IncidentPage } from "@/features/discipline/incident-page";

export const metadata: Metadata = { title: "Discipline record" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <IncidentPage id={id} />
    </Suspense>
  );
}
