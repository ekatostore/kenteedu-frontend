import type { ReactNode } from "react";

import { KenteStripe } from "@repo/ui/kente-stripe";
import { MotionProvider } from "@/components/motion/motion-provider";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <div className="flex min-h-dvh flex-col">
        <SkipLink />
        <KenteStripe size="lg" />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col focus-visible:outline-none">
          {children}
        </main>
        <SiteFooter />
      </div>
    </MotionProvider>
  );
}
