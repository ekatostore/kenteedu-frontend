import type { Metadata } from "next";

import { SchoolDayPage } from "@/features/timetable/school-day-page";

export const metadata: Metadata = { title: "School day" };

export default function Page() {
  return <SchoolDayPage />;
}
