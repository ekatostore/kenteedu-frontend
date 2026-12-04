"use client";

import { Tabs } from "radix-ui";
import { useSyncExternalStore, type ReactNode } from "react";

export interface MessageTabItem {
  id: string;
  label: string;
  when: string;
  time: string;
  icon: ReactNode;
  panel: ReactNode;
}

const WIDE = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Message types beside the phone. Wide screens: a timeline of one parent's day (Up/Down arrows
 * move between messages). Phones: chips that scroll sideways (Left/Right arrows).
 */
export function MessageTabs({
  items,
  label,
  dayLabel,
  intro,
  footer,
}: {
  items: readonly MessageTabItem[];
  label: string;
  /** Shown above the timeline, e.g. "One parent's Monday". */
  dayLabel: string;
  intro: ReactNode;
  footer: ReactNode;
}) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  const first = items[0]?.id;
  if (!first) return null;

  return (
    <Tabs.Root
      defaultValue={first}
      orientation={wide ? "vertical" : "horizontal"}
      className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
    >
      <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-1 lg:self-end">
        {intro}
        <div className="flex flex-col gap-3">
          <p className="hidden text-eyebrow text-on-dark-muted uppercase lg:block">{dayLabel}</p>
          <Tabs.List
            aria-label={label}
            className="relative -mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 lg:relative lg:flex-col lg:gap-1 lg:overflow-visible lg:before:absolute lg:before:top-7 lg:before:bottom-7 lg:before:left-[1.875rem] lg:before:w-px lg:before:bg-white/20"
          >
            {items.map((item) => (
              <Tabs.Trigger
                key={item.id}
                value={item.id}
                className="group relative flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left text-white ring-1 ring-white/15 transition-colors hover:bg-white/5 data-[state=active]:bg-white/10 data-[state=active]:ring-accent/70 lg:py-2.5 lg:ring-transparent"
              >
                <span className="relative z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#1c4a36] text-accent ring-1 ring-white/15 transition-colors group-data-[state=active]:bg-accent group-data-[state=active]:text-accent-foreground group-data-[state=active]:ring-accent [&_svg]:size-4.5">
                  {item.icon}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-label font-bold whitespace-nowrap">{item.label}</span>
                  <span className="hidden text-caption text-on-dark lg:block">{item.when}</span>
                </span>
                <span className="ml-auto hidden pl-3 text-caption text-on-dark-muted tabular-nums group-data-[state=active]:text-accent lg:block">
                  {item.time}
                </span>
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </div>
      </div>

      {/* Phones: right after the chips. Wide screens: right column, spanning both rows. */}
      <div className="relative lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {/* Soft light behind the phones */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 size-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-3xl"
        />
        {items.map((item) => (
          <Tabs.Content
            key={item.id}
            value={item.id}
            className="relative animate-fade-in rounded-3xl"
          >
            <p className="mb-5 text-center text-caption text-on-dark lg:hidden">
              {item.when} · {item.time}
            </p>
            {item.panel}
          </Tabs.Content>
        ))}
      </div>

      <div className="lg:col-start-1 lg:row-start-2 lg:self-start">{footer}</div>
    </Tabs.Root>
  );
}
