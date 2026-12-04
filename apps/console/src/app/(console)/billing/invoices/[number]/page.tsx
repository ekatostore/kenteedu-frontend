import type { Metadata } from "next";

import { InvoicePage } from "@/features/billing/invoice-page";

export const metadata: Metadata = { title: "Invoice" };

function decoded(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  return <InvoicePage number={decoded(number)} />;
}
