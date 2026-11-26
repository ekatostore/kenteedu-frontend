"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { isCurrentPage, mainNav, primaryCta, signInLink } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import { cn } from "@/lib/utils";

import { MobileNav } from "./mobile-nav";

/**
 * Sticky header on the brand surface.
 * - Slides away while scrolling down and returns on scroll up (transform only).
 * - Never hides near the top, while the menu is open, while it holds keyboard focus,
 *   or when the user prefers reduced motion.
 * - A soft shadow appears once the page has scrolled. It is a box-shadow on the header
 *   itself, not a layer hanging below it: in Chrome, an overhanging layer on this sliding
 *   sticky header could leave a 24px strip under it unpainted after returning to the top
 *   (the page background showed through between the header and the hero).
 */
export function SiteHeader() {
  const pathname = usePathname();
  const { direction, isAtTop } = useScrollDirection();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  const hidden = direction === "down" && !isAtTop && !menuOpen && !hasFocus;

  // Keep the header visible while keyboard focus is inside it.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const onFocusIn = () => setHasFocus(true);
    const onFocusOut = (event: FocusEvent) => {
      if (!header.contains(event.relatedTarget as Node | null)) setHasFocus(false);
    };
    header.addEventListener("focusin", onFocusIn);
    header.addEventListener("focusout", onFocusOut);
    return () => {
      header.removeEventListener("focusin", onFocusIn);
      header.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      data-surface="dark"
      data-hidden={hidden ? "" : undefined}
      data-scrolled={isAtTop ? undefined : ""}
      className={cn(
        "sticky top-0 z-40 bg-brand text-white",
        "transition-transform duration-300 ease-out motion-safe:data-hidden:-translate-y-full",
        // Shadow once scrolled. Switched on and off, not animated (transform/opacity only).
        "data-scrolled:shadow-[0_10px_24px_-12px_rgb(0_0_0/0.45)]",
      )}
    >
      <div className="container-page flex h-18 items-center justify-between gap-4">
        <Link href="/" className="shrink-0 rounded-lg" aria-label={`${siteConfig.name} — home`}>
          <Logo tone="onDark" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {mainNav.map((link) => {
              const current = isCurrentPage(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className="rounded-sm py-2 text-body-sm font-medium text-on-dark hover:text-white aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost-on-dark" size="sm" className="hidden md:inline-flex">
            <Link href={signInLink.href}>{signInLink.label}</Link>
          </Button>
          <Button asChild size="md" className="hidden md:inline-flex">
            <Link href={primaryCta.href}>{primaryCta.label}</Link>
          </Button>
          <MobileNav
            pathname={pathname}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            className="lg:hidden"
          />
        </div>
      </div>
    </header>
  );
}
