import type { Metadata } from "next";

import { ModulesPage } from "@/features/settings/modules-page";

export const metadata: Metadata = { title: "Modules · Settings" };

export default function Page() {
  return <ModulesPage />;
}
