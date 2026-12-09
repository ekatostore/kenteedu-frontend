import type { Metadata } from "next";

import { OfflinePage } from "@/features/offline/offline-page";

export const metadata: Metadata = { title: "Offline" };

export default function Page() {
  return <OfflinePage />;
}
