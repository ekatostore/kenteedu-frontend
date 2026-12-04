"use client";

import { brand } from "@repo/ui/brand";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Spinner } from "@repo/ui/spinner";
import { ArrowLeft, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { siteUrl } from "@/config/env";
import { unavailableReason, useSchoolBrand } from "@/features/school/api";
import { SchoolMark } from "@/features/school/school-mark";
import { SchoolUnavailable } from "@/features/school/school-unavailable";

import type { SchoolBrand } from "./schemas";

/** "← Back to sign in" above the heading on 03/10, 03/11, 03/12. */
export function BackToSignIn({ onClick }: { onClick?: () => void }) {
  const className =
    "mb-6 inline-flex min-h-11 items-center gap-2 font-sans text-body-sm font-bold text-success underline underline-offset-2";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        <ArrowLeft aria-hidden="true" className="size-4" /> Back to sign in
      </button>
    );
  }
  return (
    <Link href="/sign-in" className={className}>
      <ArrowLeft aria-hidden="true" className="size-4" /> Back to sign in
    </Link>
  );
}

export function AuthHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-2">
      {eyebrow && (
        <p className="font-sans text-eyebrow tracking-[0.12em] text-success uppercase">{eyebrow}</p>
      )}
      <h1 className="text-display-xl text-ink">{title}</h1>
      {children && <div className="font-body text-body text-ink-soft">{children}</div>}
    </div>
  );
}

function Address({ address }: { address: string }) {
  return (
    <p className="inline-flex items-center gap-1.5 font-sans text-body-sm">
      <Lock aria-hidden="true" className="size-3.5" />
      {address}
    </p>
  );
}

/** The welcome text and role chips at the bottom of 03/02's panel. */
export function SignInPanel() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p className="font-display text-display-2xl text-white">
        Every class, every learner, in one place.
      </p>
      <p className="font-body text-lead text-on-dark">
        Admissions, attendance, results, fees and communication for your whole school community.
      </p>
      <ul className="flex flex-wrap gap-2" aria-label="For">
        {["Admins", "Teachers", "Parents", "Students"].map((who) => (
          <li
            key={who}
            className="rounded-full bg-accent px-3 py-1 font-sans text-label font-bold text-accent-foreground"
          >
            {who}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "School accounts are created by the KenteEdu team." under the sign-in form. */
export function AccountsNote({ address }: { address: string }) {
  return (
    <div className="mt-8 flex flex-col items-center gap-1 rounded-xl bg-surface-sunken px-5 py-4 text-center font-sans text-body-sm text-ink-soft">
      <Address address={address} />
      <p>
        School accounts are created by the {brand.name} team.{" "}
        <a
          href={siteUrl("/contact")}
          className="font-bold text-success underline underline-offset-2"
        >
          Contact sales
        </a>
      </p>
    </div>
  );
}

/**
 * The sign-in screens: the school's green panel on the left (its name and mark, kente bands
 * top and bottom), the form on the right. Phones get a slim band on top instead. The school
 * comes from GET auth/school/; if the API refuses the whole school, that's all that shows.
 *
 * `panel` replaces the address at the bottom of the panel (03/02's welcome, 03/09's plan).
 */
export function AuthShell({
  panel,
  children,
}: {
  panel?: (school: SchoolBrand) => ReactNode;
  children: ReactNode;
}) {
  const school = useSchoolBrand();

  if (school.isError) {
    const reason = unavailableReason(school.error);
    if (reason) {
      return (
        <SchoolUnavailable
          reason={reason}
          message={school.error.message}
          onRetry={() => void school.refetch()}
        />
      );
    }
  }

  if (school.isPending) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface">
        <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
          <Spinner /> Opening your school…
        </p>
      </main>
    );
  }

  const data = school.data;
  const name = data?.name ?? "Your school";

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside
        data-surface="dark"
        aria-label={name}
        className="relative hidden flex-col overflow-hidden bg-brand text-on-dark lg:flex"
      >
        <KenteStripe size="sm" />
        <div className="flex flex-1 flex-col justify-between gap-10 px-12 py-12 xl:px-16">
          <div className="flex items-center gap-4">
            <SchoolMark name={name} initial={data?.initial} logoUrl={data?.logo_url} size="lg" />
            <p className="font-display text-display-md font-bold text-white">{name}</p>
          </div>
          {data && panel ? panel(data) : data && <Address address={data.address} />}
        </div>
        <KenteStripe size="sm" />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header data-surface="dark" className="bg-brand lg:hidden">
          <KenteStripe size="sm" />
          <div className="flex items-center gap-3 px-5 py-3 sm:px-8">
            <SchoolMark name={name} initial={data?.initial} logoUrl={data?.logo_url} />
            <p className="font-display text-title font-bold text-white">{name}</p>
          </div>
        </header>
        {school.isError && (
          // Not the school itself: the API couldn't be reached. The form still shows; sending it
          // explains what went wrong.
          <p role="status" className="sr-only">
            {school.error.message}
          </p>
        )}
        <main
          id="main"
          tabIndex={-1}
          className="flex flex-1 justify-center px-5 py-10 outline-none sm:px-8 sm:py-14 lg:items-center lg:py-16"
        >
          <div className="w-full max-w-[30rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
