import type { ReactNode } from "react";

import { SetupGate } from "@/features/setup/setup-shell";

/** The setup wizard (03/03–08) has its own full-screen layout, outside the app's shell. */
export default function SetupLayout({ children }: { children: ReactNode }) {
  return <SetupGate>{children}</SetupGate>;
}
