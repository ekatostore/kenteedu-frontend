import type { Metadata } from "next";
import { Suspense } from "react";

import { ExamTimetablePage } from "@/features/exams/exam-timetable-page";

export const metadata: Metadata = { title: "Exam timetable" };

export default function Page() {
  return (
    <Suspense>
      <ExamTimetablePage />
    </Suspense>
  );
}
