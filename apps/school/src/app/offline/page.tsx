import type { Metadata } from "next";

import { OfflinePage } from "@/features/offline/offline-page";

export const metadata: Metadata = { title: "Offline" };

/** What the installed app shows for a page it hasn't kept, with no connection (P1). */
export default function Page() {
  return <OfflinePage />;
}
