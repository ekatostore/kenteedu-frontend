import type { Metadata } from "next";

import { EditStudentPage } from "@/features/students/student-form-page";

export const metadata: Metadata = { title: "Edit student" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditStudentPage id={id} />;
}
