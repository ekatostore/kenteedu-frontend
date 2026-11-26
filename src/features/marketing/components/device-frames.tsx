import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * Device frames for product illustrations. Unless `decorative`, each frame is one image to
 * assistive tech (role="img" + description): screen readers hear a summary rather than every
 * number in the mock-up.
 */

function a11yProps(description: string | undefined) {
  return description
    ? ({ role: "img", "aria-label": description } as const)
    : ({ "aria-hidden": true } as const);
}

/* ── Browser window with a mini app sidebar ──────────────────────────── */

export function BrowserFrame({
  address,
  description,
  children,
  activeNav = 0,
  className,
}: {
  address: string;
  /** Omit for a purely decorative frame. */
  description?: string;
  children: ReactNode;
  /** Which sidebar item is highlighted. */
  activeNav?: number;
  className?: string;
}) {
  return (
    <div
      {...a11yProps(description)}
      className={cn(
        "@container w-full overflow-hidden rounded-2xl bg-surface-raised text-ink shadow-[0_30px_60px_-24px_rgb(0_0_0/0.55)] ring-1 ring-black/10 select-none",
        className,
      )}
    >
      {/* Window bar */}
      <div className="flex items-center gap-3 border-b border-line bg-[#f7f2e6] px-3.5 py-2.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ee6a5f]" />
          <span className="size-2.5 rounded-full bg-[#f5bd4f]" />
          <span className="size-2.5 rounded-full bg-[#61c454]" />
        </span>
        <span className="hidden items-center gap-1 text-muted @sm:flex">
          <ChevronLeft className="size-3.5" />
          <ChevronRight className="size-3.5 opacity-50" />
        </span>
        <span className="mx-auto flex max-w-[22rem] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md bg-surface-raised px-3 py-1 text-micro text-muted ring-1 ring-line">
          <LockKeyhole className="size-3 shrink-0 text-success" />
          <span className="truncate">{address}</span>
        </span>
        <span className="hidden w-12 @sm:block" />
      </div>

      <div className="flex">
        {/* App sidebar (wider windows only) */}
        <div className="hidden w-14 shrink-0 flex-col items-center gap-3 bg-brand py-4 @lg:flex">
          <span className="mb-2 inline-flex size-8 items-center justify-center rounded-lg bg-accent text-micro font-extrabold text-ink-deep">
            N
          </span>
          {[0, 1, 2, 3, 4].map((index) => (
            <span
              key={index}
              className={cn(
                "h-2 w-6 rounded-full",
                index === activeNav ? "bg-accent" : "bg-white/20",
              )}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1 bg-surface p-3.5 @md:p-5">{children}</div>
      </div>
    </div>
  );
}

/* ── Smartphone ──────────────────────────────────────────────────────── */

function SignalBars({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-end gap-[2px]", className)}>
      {[4, 6, 8, 10].map((height) => (
        <span key={height} className="w-[3px] rounded-[1px] bg-current" style={{ height }} />
      ))}
    </span>
  );
}

function Battery({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-[1px]", className)}>
      <span className="flex h-[10px] w-[20px] items-center rounded-[3px] border border-current/60 p-[1.5px]">
        <span className="h-full w-[75%] rounded-[1px] bg-current" />
      </span>
      <span className="h-[4px] w-[1.5px] rounded-r-sm bg-current/60" />
    </span>
  );
}

export function PhoneFrame({
  description,
  children,
  statusBarClassName = "text-ink",
  screenClassName = "bg-surface text-ink",
  time = "08:15",
  className,
}: {
  /** Omit for a purely decorative frame. */
  description?: string;
  children: ReactNode;
  /** Colours behind the clock and icons, to match the app's header. */
  statusBarClassName?: string;
  /** Screen background and text colour. */
  screenClassName?: string;
  /** Clock in the status bar. */
  time?: string;
  className?: string;
}) {
  return (
    <div
      {...a11yProps(description)}
      className={cn("relative mx-auto w-[17.5rem] max-w-full shrink-0 select-none", className)}
    >
      {/* Side buttons */}
      <span className="absolute top-[6.5rem] -left-[3px] h-7 w-[3px] rounded-l-sm bg-[#2a2924]" />
      <span className="absolute top-[9rem] -left-[3px] h-11 w-[3px] rounded-l-sm bg-[#2a2924]" />
      <span className="absolute top-[12.25rem] -left-[3px] h-11 w-[3px] rounded-l-sm bg-[#2a2924]" />
      <span className="absolute top-[9.5rem] -right-[3px] h-16 w-[3px] rounded-r-sm bg-[#2a2924]" />

      {/* Body: metal rim, then black bezel */}
      <div className="rounded-[3rem] bg-linear-to-b from-[#4a4842] via-[#24231f] to-[#3a3833] p-[3px] shadow-[0_40px_70px_-28px_rgb(0_0_0/0.75)]">
        <div className="rounded-[2.85rem] bg-[#0b0b09] p-[9px]">
          <div
            className={cn(
              "relative flex aspect-[9/19.2] flex-col overflow-hidden rounded-[2.3rem]",
              screenClassName,
            )}
          >
            {/* Status bar with the camera island */}
            <div
              className={cn(
                "relative flex h-9 shrink-0 items-center justify-between px-6 pt-1 text-[0.6875rem] font-semibold tabular-nums",
                statusBarClassName,
              )}
            >
              <span>{time}</span>
              <span className="absolute top-2 left-1/2 h-[1.4rem] w-[5.25rem] -translate-x-1/2 rounded-full bg-black" />
              <span className="flex items-center gap-1.5">
                <SignalBars />
                <Battery />
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">{children}</div>
            {/* Home indicator */}
            <span className="pointer-events-none absolute bottom-1.5 left-1/2 h-[4px] w-24 -translate-x-1/2 rounded-full bg-current opacity-60" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A thin progress bar for mock-ups. */
export function MiniBar({ value, className }: { value: number; className?: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
      <span
        className={cn("block h-full rounded-full bg-success", className)}
        style={{ width: `${value}%` }}
      />
    </span>
  );
}

/** Bottom tab bar of the mobile app mock-ups. */
export function AppTabBar({ items, active }: { items: readonly string[]; active: number }) {
  return (
    <div className="mt-auto grid shrink-0 grid-cols-4 border-t border-line bg-surface-raised px-2 pt-2 pb-5">
      {items.map((item, index) => (
        <span
          key={item}
          className={cn(
            "flex flex-col items-center gap-1 text-[0.5625rem] font-bold",
            index === active ? "text-brand" : "text-muted",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-5 rounded-full",
              index === active ? "bg-brand" : "bg-surface-muted",
            )}
          />
          {item}
        </span>
      ))}
    </div>
  );
}
