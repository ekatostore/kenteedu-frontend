import type { Metadata } from "next";

import { IntegrationsPage } from "@/features/settings/integrations-page";

export const metadata: Metadata = { title: "Integrations · Settings" };

export default function Page() {
  return <IntegrationsPage />;
}
