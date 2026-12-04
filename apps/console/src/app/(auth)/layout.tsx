import { KenteStripe } from "@repo/ui/kente-stripe";
import type { ReactNode } from "react";

/** Sign-in and setup links: a white card on the dark page, kente band on top (01). */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-ink-deep">
      <KenteStripe size="sm" />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-lg rounded-3xl bg-surface-raised p-7 sm:p-10">{children}</div>
      </main>
    </div>
  );
}
