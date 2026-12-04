import type { Metadata } from "next";

import { YearsPage } from "@/features/academic-setup/years-page";

export const metadata: Metadata = { title: "Academic setup" };

export default function Page() {
  return <YearsPage />;
}
