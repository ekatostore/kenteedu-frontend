"use client";

import { Sheet, SheetContent, SheetTitle } from "@repo/ui/sheet";
import { useState, type ReactNode } from "react";

import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

/** Sidebar on the left from large screens; a slide-in menu below that. */
export function ConsoleShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-accent px-4 py-3 font-bold text-accent-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh lg:block">
        <Sidebar />
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          closeLabel="Close menu"
          aria-describedby={undefined}
          className="right-auto left-0 scrollbar-none bg-ink-deep p-0 data-[state=closed]:animate-none data-[state=open]:animate-none"
        >
          <SheetTitle className="sr-only">Console menu</SheetTitle>
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-col">
        <TopBar onOpenMenu={() => setMenuOpen(true)} />
        <main
          id="main"
          tabIndex={-1}
          className="flex-1 overflow-x-clip px-4 py-8 outline-none sm:px-8 sm:py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
