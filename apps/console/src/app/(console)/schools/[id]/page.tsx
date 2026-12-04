import type { Metadata } from "next";

import { SchoolPage } from "@/features/schools/school-page";

export const metadata: Metadata = { title: "School" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SchoolPage id={id} />;
}
