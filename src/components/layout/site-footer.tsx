import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { footerNav, primaryCta } from "@/config/navigation";
import { siteConfig } from "@/config/site";

// Evaluated at build time (pages are static); the year updates with the next deployment.
const YEAR = new Date().getFullYear();

export function SiteFooter() {
  const { address, phone, email } = siteConfig.contact;

  return (
    <footer data-surface="dark" className="bg-ink-deep text-on-dark-muted">
      <div className="container-page grid gap-12 py-14 md:py-16 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
        <div className="flex flex-col items-start gap-5">
          <Link href="/" className="rounded-lg" aria-label={`${siteConfig.name} — home`}>
            <Logo tone="onDark" />
          </Link>
          <p className="max-w-xs text-body-sm">
            School management for basic, JHS and SHS schools in Ghana.
          </p>
          <Button asChild size="md">
            <Link href={primaryCta.href}>{primaryCta.label}</Link>
          </Button>
        </div>

        <nav aria-label="Footer" className="grid gap-10 sm:grid-cols-3">
          {footerNav.map((group) => (
            <div key={group.title} className="flex flex-col gap-4">
              <h2 className="font-sans text-label text-white">{group.title}</h2>
              <ul className="flex flex-col gap-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-9 items-center rounded-sm text-body-sm hover:text-white hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-caption md:flex-row md:items-center md:justify-between">
          <p>
            © {YEAR} {siteConfig.name}. All rights reserved.
          </p>
          {/* TODO(copy): real company address, phone and email. */}
          <p>
            {address} · {phone} · {email}
          </p>
        </div>
      </div>
    </footer>
  );
}
