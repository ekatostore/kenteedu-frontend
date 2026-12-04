import type { Metadata } from "next";

import { SetupStart } from "@/features/setup/setup-pages";

export const metadata: Metadata = { title: "School setup" };

export default function Page() {
  return <SetupStart />;
}
