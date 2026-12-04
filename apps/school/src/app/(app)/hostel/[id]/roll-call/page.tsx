import type { Metadata } from "next";
import { Suspense } from "react";

import { RollCallPage } from "@/features/hostel/roll-call-page";

export const metadata: Metadata = { title: "Roll call" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <RollCallPage id={id} />
    </Suspense>
  );
}
