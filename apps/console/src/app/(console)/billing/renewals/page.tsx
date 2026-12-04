import type { Metadata } from "next";

import { RenewalsPage } from "@/features/billing/renewals-page";

export const metadata: Metadata = { title: "Renewal calendar" };

export default function Page() {
  return <RenewalsPage />;
}
