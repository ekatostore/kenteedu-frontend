"use client";

import { Button } from "@repo/ui/button";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Hammer, Lock, PowerOff, SearchX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { MODULE_LABELS, type Action } from "@/features/auth/access";
import { useSession } from "@/features/auth/session";

/** The card in the middle of 03/13, 03/14 and 03/15: kente band, icon, eyebrow, title. */
function StatusCard({
  icon,
  iconClassName,
  eyebrow,
  title,
  children,
  actions,
}: {
  icon: ReactNode;
  iconClassName: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="mx-auto mt-6 max-w-xl overflow-hidden rounded-2xl border border-line bg-surface-raised">
      <KenteStripe size="sm" />
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center sm:px-10">
        <span
          className={`flex size-16 items-center justify-center rounded-2xl ${iconClassName}`}
          aria-hidden="true"
        >
          {icon}
        </span>
        <p className="font-sans text-eyebrow tracking-[0.12em] text-ink-soft uppercase">
          {eyebrow}
        </p>
        <h1 className="text-display-xl text-ink">{title}</h1>
        <div className="max-w-md font-body text-body text-ink-soft">{children}</div>
        <div className="mt-3 flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </div>
  );
}

function DashboardButton() {
  return (
    <Button asChild variant="outline">
      <Link href="/dashboard">Go to dashboard</Link>
    </Button>
  );
}

/** 03/14: the role can't open this page. */
export function NoPermission({ module }: { module: string }) {
  const { account } = useSession();
  const label = MODULE_LABELS[module] ?? module;
  return (
    <StatusCard
      icon={<Lock className="size-7" />}
      iconClassName="bg-danger-soft text-danger"
      eyebrow="Error 403"
      title="You don’t have access to this page"
      actions={<DashboardButton />}
    >
      Your role (<strong>{account.role.name}</strong>) can’t open <strong>{label}</strong>. If you
      need it for your work, ask a school admin to update your permissions.
    </StatusCard>
  );
}

/** 03/15: the school has this module turned off. */
export function ModuleOff({ module }: { module: string }) {
  const { can } = useSession();
  const label = MODULE_LABELS[module] ?? module;
  return (
    <StatusCard
      icon={<PowerOff className="size-7" />}
      iconClassName="bg-accent text-accent-foreground"
      eyebrow="Module off"
      title={`${label} is turned off`}
      actions={
        <>
          {can("settings", "edit") && (
            <Button asChild variant="brand">
              <Link href="/settings/modules">Turn on in Settings</Link>
            </Button>
          )}
          <DashboardButton />
        </>
      }
    >
      This school isn’t using the {label} module right now. Anything saved in it earlier is kept
      safely and comes back when it’s turned on.
    </StatusCard>
  );
}

/** 03/13: nothing at this address. */
export function PageNotFound() {
  return (
    <StatusCard
      icon={<SearchX className="size-7" />}
      iconClassName="bg-surface-sunken text-ink-soft"
      eyebrow="Error 404"
      title="We can’t find that page"
      actions={<DashboardButton />}
    >
      The link may be old, or the page may have moved. Use the menu to find what you need.
    </StatusCard>
  );
}

/** A page whose screens are still being built (each stage replaces some of these). */
export function ComingSoon({ title }: { title: string }) {
  return (
    <StatusCard
      icon={<Hammer className="size-7" />}
      iconClassName="bg-accent-soft text-accent-ink"
      eyebrow="Coming soon"
      title={title}
      actions={<DashboardButton />}
    >
      This part of the school app is being built and arrives in a coming update.
    </StatusCard>
  );
}

/**
 * Wrap a page that needs a permission: shows 03/15 when the module is off and 03/14 when the
 * role lacks it. The sidebar already hides such links; this covers typed or shared addresses.
 * The API checks again anyway.
 */
export function RequiresAccess({
  module,
  action = "view",
  children,
}: {
  module: string;
  action?: Action;
  children: ReactNode;
}) {
  const { access } = useSession();
  const state = access(module, action);
  if (state === "module_off") return <ModuleOff module={module} />;
  if (state === "denied") return <NoPermission module={module} />;
  return children;
}
