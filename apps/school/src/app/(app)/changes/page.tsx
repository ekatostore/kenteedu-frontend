import type { Metadata } from "next";

import { ChangesPage } from "@/features/offline/changes-page";

export const metadata: Metadata = { title: "Changes on this phone" };

export default function Page() {
  return <ChangesPage />;
}
