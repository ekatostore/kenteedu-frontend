import type { Metadata } from "next";

import { NewStaffPage } from "@/features/staff/staff-form-page";

export const metadata: Metadata = { title: "Add staff member" };

export default function Page() {
  return <NewStaffPage />;
}
