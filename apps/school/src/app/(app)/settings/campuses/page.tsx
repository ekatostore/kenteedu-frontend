import type { Metadata } from "next";

import { CampusesPage } from "@/features/settings/campuses-page";

export const metadata: Metadata = { title: "Campuses · Settings" };

export default function Page() {
  return <CampusesPage />;
}
