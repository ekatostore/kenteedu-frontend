import type { ReactNode } from "react";

import { SetupGate } from "@/features/setup/setup-shell";

export default function SetupLayout({ children }: { children: ReactNode }) {
  return <SetupGate>{children}</SetupGate>;
}
