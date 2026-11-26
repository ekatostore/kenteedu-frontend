import type { ReactNode } from "react";

import { KenteStripe } from "@/components/brand/kente-stripe";

export interface StatusPanelProps {
  icon: ReactNode;
  eyebrow: string;
  title: ReactNode;
  children: ReactNode;
  actions: ReactNode;
}

/** Centred card used by the 404 and error pages: a dark band with a white card overlapping it. */
export function StatusPanel({ icon, eyebrow, title, children, actions }: StatusPanelProps) {
  return (
    <>
      <div data-surface="dark" className="h-20 bg-brand" aria-hidden="true" />
      <div className="container-page -mt-12 pb-20">
        <section className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-line bg-surface-raised shadow-lg">
          <div className="flex flex-col items-center gap-5 px-6 py-12 text-center sm:px-12">
            <span className="inline-flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
              {icon}
            </span>
            <p className="text-eyebrow text-success uppercase">{eyebrow}</p>
            <h1 className="text-display-lg">{title}</h1>
            <div className="max-w-md text-lead text-muted">{children}</div>
            <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>
          </div>
          <KenteStripe size="lg" />
        </section>
      </div>
    </>
  );
}
