import type { Metadata } from "next";
import { Suspense } from "react";

import { NotesPage } from "@/features/lesson-notes/notes-page";

export const metadata: Metadata = { title: "Lesson notes" };

export default function Page() {
  return (
    <Suspense>
      <NotesPage />
    </Suspense>
  );
}
