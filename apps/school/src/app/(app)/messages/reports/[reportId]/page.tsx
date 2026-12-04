import type { Metadata } from "next";

import { ReportPage } from "@/features/messages/reports-page";

export const metadata: Metadata = { title: "Reported message · Messages" };

export default async function Page({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  return <ReportPage id={reportId} />;
}
