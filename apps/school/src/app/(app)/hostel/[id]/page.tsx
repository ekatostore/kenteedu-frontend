import type { Metadata } from "next";

import { HostelDetailPage } from "@/features/hostel/hostel-detail";

export const metadata: Metadata = { title: "Hostel" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HostelDetailPage id={id} />;
}
