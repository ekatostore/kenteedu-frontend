"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Spinner } from "@repo/ui/spinner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

import { firstTab, SETTINGS_TABS, visibleTabs, type SettingsTab } from "./tabs";

function Tabs({ current }: { current: SettingsTab }) {
  const { account, can } = useSession();
  return (
    <nav aria-label="Settings" className="tab-strip mb-6">
      <ul className="flex min-w-max gap-2">
        {visibleTabs(can, account.enabled_modules).map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              aria-current={tab.key === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                tab.key === current
                  ? "border-accent font-bold text-ink"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Every Settings page: "Administration / Settings", the school, the tabs, then the tab. */
export function SettingsFrame({
  tab,
  actions,
  children,
}: {
  tab: SettingsTab;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { account } = useSession();
  const needed = SETTINGS_TABS.find((item) => item.key === tab)?.module ?? "settings";
  return (
    <>
      <PageHeader
        eyebrow="Administration / Settings"
        title="Settings"
        description={account.school.name}
        actions={actions}
        className="mb-6"
      />
      <Tabs current={tab} />
      <RequiresAccess module={needed}>{children}</RequiresAccess>
    </>
  );
}

/** A tab while its data loads. */
export function TabLoading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-6">
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

/** A tab whose data couldn't be loaded. */
export function TabError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Alert tone="danger" role="alert" title="We couldn’t load this">
        {message}
      </Alert>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/** /settings: the first tab this person may open. */
export function SettingsIndex() {
  const { can } = useSession();
  const router = useRouter();
  const target = firstTab(can);

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  if (!target) {
    return (
      <SettingsFrame tab="general">
        <span />
      </SettingsFrame>
    );
  }
  return (
    <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
      <Spinner /> Opening settings…
    </p>
  );
}
