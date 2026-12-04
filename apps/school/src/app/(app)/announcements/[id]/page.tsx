import type { Metadata } from "next";

import { AnnouncementPage } from "@/features/announcements/announcement-page";

export const metadata: Metadata = { title: "Announcement" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AnnouncementPage id={id} />;
}
