import type { ReactNode } from "react";

import { PageTransition } from "@/components/motion/page-transition";

/** Re-mounts on every navigation between marketing pages, so each page fades in. */
export default function MarketingTemplate({ children }: Readonly<{ children: ReactNode }>) {
  return <PageTransition>{children}</PageTransition>;
}
