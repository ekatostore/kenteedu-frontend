import type { Metadata } from "next";
import { Suspense } from "react";

import { StaffProfilePage } from "@/features/staff/staff-profile";

export const metadata: Metadata = { title: "Staff member" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <StaffProfilePage id={id} />
    </Suspense>
  );
}
