import type { Metadata } from "next";

import { SupportAccessPage } from "@/features/support/support-access-page";

export const metadata: Metadata = { title: "Support access · Settings" };

export default function Page() {
  return <SupportAccessPage />;
}
