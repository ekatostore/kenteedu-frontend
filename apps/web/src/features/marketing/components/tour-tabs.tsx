"use client";

import { Tabs } from "radix-ui";
import type { ReactNode } from "react";

export interface TourTabItem {
  id: string;
  label: string;
  icon: ReactNode;
  panel: ReactNode;
}

/**
 * Tabs for the product tour (Radix: arrow keys move between tabs, Home/End jump, the panel is
 * linked to its tab). Only the chosen panel is rendered.
 */
export function TourTabs({ items, label }: { items: readonly TourTabItem[]; label: string }) {
  const first = items[0]?.id;
  if (!first) return null;

  return (
    <Tabs.Root defaultValue={first} className="flex flex-col gap-8 md:gap-10">
      {/* Segmented control; scrolls sideways on narrow phones. */}
      <div className="relative -mx-5 [scrollbar-width:none] overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex sm:justify-center sm:overflow-visible sm:px-0">
        <Tabs.List
          aria-label={label}
          className="inline-flex gap-1 rounded-2xl bg-surface-raised p-1.5 shadow-[0_12px_30px_-18px_rgb(30_29_25/0.35)] ring-1 ring-line"
        >
          {items.map((item) => (
            <Tabs.Trigger
              key={item.id}
              value={item.id}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 text-label whitespace-nowrap text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink data-[state=active]:bg-brand data-[state=active]:text-white data-[state=active]:shadow-sm sm:px-5 [&_svg]:size-4.5 data-[state=active]:[&_svg]:text-accent"
            >
              {item.icon}
              {item.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>

      {items.map((item) => (
        <Tabs.Content key={item.id} value={item.id} className="animate-fade-in rounded-3xl">
          {item.panel}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
