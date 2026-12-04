import type { Metadata } from "next";

import { YearFormPage } from "@/features/academic-setup/year-form-page";

export const metadata: Metadata = { title: "Academic year" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <YearFormPage id={id} />;
}
