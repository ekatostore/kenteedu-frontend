import type { Metadata } from "next";
import { Suspense } from "react";

import { BookPage } from "@/features/library/book-pages";

export const metadata: Metadata = { title: "Book" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <BookPage id={id} />
    </Suspense>
  );
}
