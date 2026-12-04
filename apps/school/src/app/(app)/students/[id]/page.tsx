import type { Metadata } from "next";
import { Suspense } from "react";

import { StudentProfilePage } from "@/features/students/student-profile";

export const metadata: Metadata = { title: "Student" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <StudentProfilePage id={id} />
    </Suspense>
  );
}
