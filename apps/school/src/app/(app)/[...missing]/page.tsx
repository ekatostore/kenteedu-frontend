import type { Metadata } from "next";

import { PageNotFound } from "@/features/shell/status-pages";

export const metadata: Metadata = { title: "Page not found" };

export default function Page() {
  return <PageNotFound />;
}
