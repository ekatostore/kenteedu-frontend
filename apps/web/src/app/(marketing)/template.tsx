import type { ReactNode } from "react";

import { PageTransition } from "@/components/motion/page-transition";

export default function MarketingTemplate({ children }: Readonly<{ children: ReactNode }>) {
  return <PageTransition>{children}</PageTransition>;
}
