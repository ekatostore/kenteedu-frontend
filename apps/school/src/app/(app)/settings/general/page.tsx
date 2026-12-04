import type { Metadata } from "next";

import { GeneralPage } from "@/features/settings/general-page";

export const metadata: Metadata = { title: "General · Settings" };

export default function Page() {
  return <GeneralPage />;
}
