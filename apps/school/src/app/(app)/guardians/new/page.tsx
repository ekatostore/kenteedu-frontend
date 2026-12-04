import type { Metadata } from "next";

import { NewGuardianPage } from "@/features/guardians/new-guardian-page";

export const metadata: Metadata = { title: "Add parent or guardian" };

export default function Page() {
  return <NewGuardianPage />;
}
