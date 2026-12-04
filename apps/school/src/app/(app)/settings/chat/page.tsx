import type { Metadata } from "next";

import { ChatSettingsPage } from "@/features/settings/chat-settings-page";

export const metadata: Metadata = { title: "Chat · Settings" };

export default function Page() {
  return <ChatSettingsPage />;
}
