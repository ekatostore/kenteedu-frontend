import type { Metadata } from "next";

import { YearFormPage } from "@/features/academic-setup/year-form-page";

export const metadata: Metadata = { title: "New academic year" };

export default function Page() {
  return <YearFormPage id={null} />;
}
