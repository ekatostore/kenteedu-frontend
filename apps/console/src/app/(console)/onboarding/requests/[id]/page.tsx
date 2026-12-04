import type { Metadata } from "next";

import { RequestPage } from "@/features/onboarding/request-page";

export const metadata: Metadata = { title: "Onboarding request" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestPage id={id} />;
}
