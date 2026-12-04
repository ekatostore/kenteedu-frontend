import type { Metadata } from "next";

import { RegisterPage } from "@/features/transport/register-page";

export const metadata: Metadata = { title: "Boarding register" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RegisterPage id={id} />;
}
