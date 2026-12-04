import type { Metadata } from "next";

import { EditStaffPage } from "@/features/staff/staff-form-page";

export const metadata: Metadata = { title: "Edit staff member" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditStaffPage id={id} />;
}
