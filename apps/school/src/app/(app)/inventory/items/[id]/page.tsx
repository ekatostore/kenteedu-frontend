import type { Metadata } from "next";

import { ItemPage } from "@/features/inventory/item-page";

export const metadata: Metadata = { title: "Stock item" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ItemPage id={id} />;
}
