import type { ReactNode } from "react";

import { ConsoleGate } from "@/features/shell/console-gate";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return <ConsoleGate>{children}</ConsoleGate>;
}
