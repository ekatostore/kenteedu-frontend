"use client";

import { Card } from "@repo/ui/card";
import { PageHeader } from "@repo/ui/page-header";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/session";

export interface RequiresPermissionProps {
  /** e.g. "onboarding.view" (backend apps/console/roles.py). */
  permission: string;
  title: string;
  children: ReactNode;
}

/**
 * The sidebar hides links people can't use, but an address can still be typed or shared.
 * This says so plainly instead of showing a page of errors. The API checks again anyway.
 */
export function RequiresPermission({ permission, title, children }: RequiresPermissionProps) {
  const { can, staff } = useSession();
  if (can(permission)) return children;
  return (
    <>
      <PageHeader title={title} />
      <Card className="flex max-w-2xl items-start gap-4">
        <Lock aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-muted" />
        <div className="flex flex-col gap-1 font-sans">
          <p className="text-body font-semibold text-ink">
            Your role ({staff.role_label}) can’t open this page.
          </p>
          <p className="text-body-sm text-muted">
            If you need it for your work, ask a Platform Super Admin to change your role.
          </p>
        </div>
      </Card>
    </>
  );
}
