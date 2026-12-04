"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import Link from "next/link";
import { useState } from "react";

import { signOut } from "@/features/auth/api";
import { useSession } from "@/features/auth/session";
import { leaveDevice } from "@/features/offline/leave";
import { OfflineNotice } from "@/features/offline/offline-notices";
import { untilLine } from "@/features/support/support";

const BILLING_TONE: Record<string, "danger" | "warning" | "info"> = {
  read_only: "danger",
  paused: "warning",
  overdue: "danger",
  due_soon: "warning",
  trial_ending: "info",
};

const BILLING_ACTION: Record<string, { label: string; href: string }> = {
  renew: { label: "Renew now", href: "/settings/subscription/renew" },
  pay: { label: "Pay now", href: "/settings/subscription/renew" },
  choose_plan: { label: "Choose a plan", href: "/settings/subscription" },
};

const link = "font-bold underline underline-offset-2";

/**
 * The banners above every page: the subscription (09/09: read-only, overdue, renewal coming,
 * trial ending; only School Admins get these, everyone else just "changes are paused" while
 * read-only), setup that isn't finished, and two-step that's required but can't be on yet.
 */
/** KenteEdu support is looking (view only): who, until when, and a way out. */
function SupportBanner({ staffName, expiresAt }: { staffName: string; expiresAt: string | null }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <Alert tone="info" title={`KenteEdu support · ${staffName}`}>
      <span className="flex flex-wrap items-center gap-3">
        {`You’re viewing this school as support, ${untilLine(expiresAt) || "for now"}. Nothing can be changed or sent, and lists can’t be exported.`}
        <Button
          size="sm"
          variant="outline"
          loading={leaving}
          loadingText="Leaving…"
          onClick={() => {
            setLeaving(true);
            void signOut()
              .catch(() => undefined)
              .finally(() => {
                void leaveDevice().finally(() => window.location.replace("/sign-in"));
              });
          }}
        >
          Leave the school
        </Button>
      </span>
    </Alert>
  );
}

export function ShellNotices() {
  const { account, can } = useSession();
  const notice = account.billing_notice;
  const canManage = can("settings", "edit");
  const action = notice ? BILLING_ACTION[notice.action] : undefined;

  return (
    <>
      <OfflineNotice />
      {account.support && (
        <SupportBanner
          staffName={account.support.staff_name}
          expiresAt={account.support.expires_at}
        />
      )}
      {notice && (
        <Alert tone={BILLING_TONE[notice.kind] ?? "info"} title={notice.title}>
          {notice.message}
          {canManage && action && (
            <>
              {" "}
              <Link href={action.href} className={link}>
                {action.label}
              </Link>
            </>
          )}
        </Alert>
      )}
      {account.setup.required && (
        <Alert tone="info" title="Finish setting up your school">
          A few steps (school profile, academic year, classes, team) and it’s ready for everyone.{" "}
          <Link href="/setup" className={link}>
            Continue setup
          </Link>
        </Alert>
      )}
      {account.two_step.setup_required && (
        <Alert tone="warning" title="Turn on two-step verification">
          {account.two_step.required_reason || "It’s required for your role"}. Add a phone number to
          your profile first.{" "}
          <Link href="/profile" className={link}>
            Open my profile
          </Link>
        </Alert>
      )}
    </>
  );
}
