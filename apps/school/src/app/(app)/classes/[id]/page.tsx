import type { Metadata } from "next";
import { Suspense } from "react";

import { ClassPage } from "@/features/classes/class-page";

export const metadata: Metadata = { title: "Class" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <ClassPage id={id} />
    </Suspense>
  );
}
