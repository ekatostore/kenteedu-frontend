import type { Metadata } from "next";

import { DatabasesPage } from "@/features/databases/databases-page";

export const metadata: Metadata = { title: "Tenant databases" };

export default function Page() {
  return <DatabasesPage />;
}
