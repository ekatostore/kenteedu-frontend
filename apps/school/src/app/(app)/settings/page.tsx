import type { Metadata } from "next";

import { SettingsIndex } from "@/features/settings/settings-shell";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsIndex />;
}
