import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { KenteStripe } from "@/components/brand/kente-stripe";
import { Logo } from "@/components/brand/logo";
import { primaryCta } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { CheckItem } from "@/features/marketing/components/check-item";

const highlights = [
  "Take the register in seconds, even on a phone",
  "Enter scores once — report cards build themselves",
  "Parents get fees, results and notices by SMS",
] as const;

function BackLink({ tone }: { tone: "onLight" | "onDark" }) {
  return (
    <Link
      href="/"
      className={
        tone === "onDark"
          ? "inline-flex min-h-11 items-center gap-1.5 rounded-md text-label text-on-dark hover:text-white"
          : "inline-flex min-h-11 items-center gap-1.5 rounded-md text-label text-ink-soft hover:text-ink"
      }
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      Back to {siteConfig.name}
    </Link>
  );
}

/**
 * Layout for sign-in screens. Large screens: a brand panel on the left and the form on
 * the right. Phones and tablets: a slim brand band on top, then the form.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Brand panel — decorative context, so it sits outside <main>. */}
      <aside
        data-surface="dark"
        aria-label={`About ${siteConfig.name}`}
        className="relative hidden flex-col justify-between overflow-hidden bg-brand px-12 pt-10 pb-20 text-on-dark lg:flex xl:px-16"
      >
        <Link href="/" aria-label={`${siteConfig.name} home`} className="self-start rounded-lg">
          <Logo tone="onDark" />
        </Link>
        <div className="flex max-w-md flex-col gap-6">
          <p className="text-eyebrow text-accent uppercase">For schools on {siteConfig.name}</p>
          <p className="font-display text-display-lg text-white">
            Your whole school, in one place.
          </p>
          <ul className="flex flex-col gap-3 text-body">
            {highlights.map((item) => (
              <CheckItem key={item} iconClassName="text-accent">
                {item}
              </CheckItem>
            ))}
          </ul>
        </div>
        <BackLink tone="onDark" />
        <KenteStripe size="lg" className="absolute inset-x-0 bottom-0" />
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Phones and tablets: compact brand band. */}
        <header data-surface="dark" className="bg-brand lg:hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3 sm:px-8">
            <Link href="/" aria-label={`${siteConfig.name} home`} className="rounded-lg">
              <Logo tone="onDark" size="sm" />
            </Link>
            <BackLink tone="onDark" />
          </div>
          <KenteStripe size="sm" />
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="flex flex-1 justify-center px-5 py-10 outline-none sm:px-8 sm:py-14 lg:items-center lg:py-16"
        >
          <div className="w-full max-w-[28rem]">{children}</div>
        </main>

        <footer className="border-t border-line px-5 py-6 text-center text-caption text-muted sm:px-8">
          <p>
            School accounts are set up by the {siteConfig.name} team.{" "}
            <Link
              href={primaryCta.href}
              className="font-semibold text-ink-soft underline underline-offset-2 hover:text-ink"
            >
              Request to join
            </Link>{" "}
            to bring your school on board.
          </p>
        </footer>
      </div>
    </div>
  );
}
