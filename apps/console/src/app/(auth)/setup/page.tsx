import type { Metadata } from "next";

import { SetupFlow } from "@/features/auth/setup-form";

export const metadata: Metadata = { title: "Set up your account" };

export default function SetupPage() {
  return <SetupFlow />;
}
