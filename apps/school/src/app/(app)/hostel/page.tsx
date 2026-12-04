import type { Metadata } from "next";
import { Suspense } from "react";

import { HostelPage } from "@/features/hostel/hostel-page";

export const metadata: Metadata = { title: "Hostel" };

export default function Page() {
  return (
    <Suspense>
      <HostelPage />
    </Suspense>
  );
}
