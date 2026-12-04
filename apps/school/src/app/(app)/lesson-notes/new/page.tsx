import type { Metadata } from "next";
import { Suspense } from "react";

import { NewNotePage } from "@/features/lesson-notes/new-note-page";

export const metadata: Metadata = { title: "New lesson note" };

export default function Page() {
  return (
    <Suspense>
      <NewNotePage />
    </Suspense>
  );
}
