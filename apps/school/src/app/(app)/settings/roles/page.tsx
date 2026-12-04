import type { Metadata } from "next";
import { Suspense } from "react";

import { RolesPage } from "@/features/settings/roles-page";

export const metadata: Metadata = { title: "Roles & permissions · Settings" };

export default function Page() {
  return (
    <Suspense>
      <RolesPage />
    </Suspense>
  );
}
