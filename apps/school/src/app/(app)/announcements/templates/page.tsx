import type { Metadata } from "next";
import { Suspense } from "react";

import { TemplatesPage } from "@/features/message-templates/templates-page";

export const metadata: Metadata = { title: "Message templates" };

export default function Page() {
  return (
    <Suspense>
      <TemplatesPage />
    </Suspense>
  );
}
