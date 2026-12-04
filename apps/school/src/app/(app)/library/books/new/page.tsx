import type { Metadata } from "next";
import { Suspense } from "react";

import { NewBookPage } from "@/features/library/book-pages";

export const metadata: Metadata = { title: "Add a book" };

export default function Page() {
  return (
    <Suspense>
      <NewBookPage />
    </Suspense>
  );
}
