import type { Metadata } from "next";
import { Suspense } from "react";

import { NotePage } from "@/features/lesson-notes/note-page";

export const metadata: Metadata = { title: "Lesson note" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <NotePage id={id} />
    </Suspense>
  );
}
