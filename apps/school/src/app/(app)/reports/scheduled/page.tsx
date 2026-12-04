import type { Metadata } from "next";

import { ScheduledPage } from "@/features/reports/scheduled-page";

export const metadata: Metadata = { title: "Scheduled reports" };

export default function Page() {
  return <ScheduledPage />;
}
