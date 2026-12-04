import type { Metadata } from "next";

import { ProvisioningPage } from "@/features/schools/provisioning-page";

export const metadata: Metadata = { title: "Setting up a school" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProvisioningPage id={id} />;
}
