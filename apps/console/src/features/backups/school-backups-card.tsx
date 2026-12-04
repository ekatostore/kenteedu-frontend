"use client";

import { Alert } from "@repo/ui/alert";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useSession } from "@/features/auth/session";

import { useBackups, useRestores, type Backup } from "./api";
import { RestoreDialog } from "./dialogs";
import { BackupsTable, RestoresTable } from "./tables";

const RECENT = 5;

/** A school's latest backups and restores on its page (02/06), with Restore for Super Admins. */
export function SchoolBackupsCard({ schoolId }: { schoolId: string }) {
  const { staff } = useSession();
  const [now] = useState(() => new Date());
  const [restoring, setRestoring] = useState<Backup | null>(null);
  const backups = useBackups({ school: schoolId, kind: "", status: "", page: 1 }, RECENT);
  const restores = useRestores({ school: schoolId, kind: "", page: 1 }, 3);

  return (
    <Card aria-labelledby="backups-heading" className="flex flex-col gap-5">
      <CardHeader className="mb-0">
        <CardTitle id="backups-heading">Backups</CardTitle>
        <Link
          href={`/backups?school=${schoolId}`}
          className="inline-flex min-h-11 items-center gap-1.5 font-sans text-body-sm font-bold text-success"
        >
          All backups &amp; restores <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </CardHeader>

      {backups.isPending && <Skeleton className="h-40 rounded-lg" />}
      {backups.isError && (
        <Alert tone="danger" role="alert">
          {backups.error.message}
        </Alert>
      )}
      {backups.data &&
        (backups.data.results.length > 0 ? (
          <BackupsTable
            rows={backups.data.results}
            showSchool={false}
            onRestore={staff.role === "super_admin" ? setRestoring : null}
            now={now}
          />
        ) : (
          <p className="font-sans text-body-sm text-muted">
            No backups yet. The first nightly one runs at 02:00, or use “Back up now”.
          </p>
        ))}

      {restores.data && restores.data.results.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-sans text-label text-ink-soft">Latest restores</h3>
          <RestoresTable rows={restores.data.results} showSchool={false} now={now} />
        </div>
      )}

      <RestoreDialog backup={restoring} onOpenChange={(open) => !open && setRestoring(null)} />
    </Card>
  );
}
