import type { Metadata } from "next";
import { Suspense } from "react";

import { MessagesPage } from "@/features/messages/messages-page";

export const metadata: Metadata = { title: "Messages" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <MessagesPage id={id} />
    </Suspense>
  );
}
