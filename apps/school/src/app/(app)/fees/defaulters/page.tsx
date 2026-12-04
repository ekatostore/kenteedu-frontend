import type { Metadata } from "next";
import { Suspense } from "react";

import { DefaultersPage } from "@/features/fees/defaulters-page";

export const metadata: Metadata = { title: "Fee defaulters" };

export default function Page() {
  return (
    <Suspense>
      <DefaultersPage />
    </Suspense>
  );
}
