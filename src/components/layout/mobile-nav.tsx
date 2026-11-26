"use client";

import { Menu } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { KenteStripe } from "@/components/brand/kente-stripe";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { isCurrentPage, mainNav, primaryCta, signInLink } from "@/config/navigation";
import { siteConfig } from "@/config/site";

interface MobileNavProps {
  pathname: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
}

/**
 * Slide-in menu for screens below `lg`. Every link is wrapped in SheetClose, so choosing one
 * closes the menu and Radix returns focus to the menu button.
 */
export function MobileNav({ pathname, open, onOpenChange, className }: MobileNavProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button variant="outline-on-dark" size="icon" className={className}>
          <Menu aria-hidden="true" />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>

      <SheetContent closeLabel="Close menu" aria-describedby={undefined}>
        <KenteStripe size="sm" />
        <div className="flex flex-1 flex-col gap-8 px-6 pt-6 pb-8">
          <Logo tone="onDark" size="sm" />
          <SheetTitle className="sr-only">Main menu</SheetTitle>

          <nav aria-label="Main">
            <ul className="flex flex-col">
              {mainNav.map((link) => {
                const current = isCurrentPage(pathname, link.href);
                return (
                  <li key={link.href}>
                    <SheetClose asChild>
                      <Link
                        href={link.href}
                        aria-current={current ? "page" : undefined}
                        className="flex min-h-12 items-center border-b border-white/10 font-display text-display-md text-white aria-[current=page]:text-accent"
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex flex-col gap-3">
            <SheetClose asChild>
              <Button asChild size="lg">
                <Link href={primaryCta.href}>{primaryCta.label}</Link>
              </Button>
            </SheetClose>
            <SheetClose asChild>
              <Button asChild size="lg" variant="outline-on-dark">
                <Link href={signInLink.href}>{signInLink.label}</Link>
              </Button>
            </SheetClose>
          </div>

          <div className="mt-auto flex flex-col gap-1 text-body-sm text-on-dark">
            <p className="font-bold text-white">Talk to our onboarding team</p>
            {/* TODO(copy): turn into tel:/WhatsApp links once the real numbers are confirmed. */}
            <p>
              Call or WhatsApp {siteConfig.contact.phone} · {siteConfig.contact.hours}
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
