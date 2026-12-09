import { cn } from "@repo/ui/cn";
import type { ReactNode } from "react";

export function Card({
  className,
  icon,
  title,
  provider,
  status,
  children,
  actions,
}: {
  className?: string;
  icon: ReactNode;
  title: string;
  provider: string;
  status: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex items-start gap-4">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-title text-ink">{title}</h2>
          <p className="font-sans text-body-sm text-muted">{`Through ${provider}`}</p>
        </div>
        {status}
      </div>
      {children}
      {actions && <div className="mt-auto flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 font-sans text-body-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-label text-muted">{label}</dt>
          <dd className="font-semibold break-words text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
