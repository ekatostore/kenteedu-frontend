"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { auditWhen } from "@/features/audit/filters";
import { useSession } from "@/features/auth/session";
import { useSchool } from "@/features/schools/api";

import { useRestore, type Restore } from "./api";
import { UndoRestoreDialog } from "./dialogs";
import { logLines, restoreTone, undoDaysLeft } from "./filters";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function BackLink() {
  return (
    <Link
      href="/backups?view=restores"
      className="mb-5 inline-flex min-h-11 items-center gap-2 font-sans text-body-sm font-bold text-success"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Restores &amp; drills
    </Link>
  );
}

function Outcome({ restore }: { restore: Restore }) {
  const school = restore.school?.name ?? "The school";
  if (restore.status === "running") {
    return (
      <Alert tone="info" title="Restoring…">
        {restore.kind === "drill"
          ? "The backup is being loaded into a scratch database to check it. The school isn’t affected."
          : `${school} shows “We’re updating…” until this finishes. This page updates by itself.`}
      </Alert>
    );
  }
  if (restore.status === "failed") {
    return (
      <Alert tone="danger" role="alert" title="The restore stopped">
        <p>{restore.error || "See the log below for the step that failed."}</p>
        {restore.kind !== "drill" && (
          <p className="mt-1">
            {school} is back on its own database, untouched, and the console team has been alerted.
          </p>
        )}
      </Alert>
    );
  }
  if (restore.status === "undone") {
    return (
      <Alert tone="warning" title="Undone">
        {school} is back on the database it used before this restore.
      </Alert>
    );
  }
  if (restore.kind === "unarchive") {
    return (
      <Alert tone="success" title="Unarchived">
        {school} is back, and suspended: reactivate it from its page when it’s ready to use.
      </Alert>
    );
  }
  if (restore.kind === "drill") {
    return (
      <Alert tone="success" title="The drill passed">
        The backup was restored into a scratch database, checked and removed.
      </Alert>
    );
  }
  return (
    <Alert tone="success" title="Restored">
      {school} is running on the restored copy.
    </Alert>
  );
}

function RestoreView({ id }: { id: string }) {
  const { staff } = useSession();
  const restore = useRestore(id);
  const [now] = useState(() => new Date());
  const [undoing, setUndoing] = useState(false);
  const box = useRef<HTMLPreElement>(null);
  const log = restore.data ? logLines(restore.data.log).join("\n") : "";
  useEffect(() => {
    const element = box.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [log]);

  const superAdmin = staff.role === "super_admin";
  const canUndo = superAdmin && restore.data?.can_undo === true;
  // The undo dialog asks for the school's subdomain, which only the school's page has.
  const school = useSchool(restore.data?.school?.id ?? "", canUndo);

  if (restore.isPending) {
    return (
      <div role="status" aria-label="Loading the restore" className="flex flex-col gap-6">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  if (restore.isError) {
    const missing = restore.error instanceof ApiError && restore.error.status === 404;
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <BackLink />
        <Alert
          tone="danger"
          role="alert"
          title={missing ? "That restore doesn’t exist" : "We couldn’t load the restore"}
        >
          {missing ? "Find it in the list instead." : restore.error.message}
        </Alert>
      </div>
    );
  }

  const data = restore.data;
  const daysLeft = undoDaysLeft(data.undo_until, now);
  const facts: [string, ReactNode][] = [
    ["From the backup of", auditWhen(data.backup.started_at, now)],
    ["Started", `${auditWhen(data.started_at, now)} by ${data.requested_by}`],
    ["Finished", data.finished_at ? auditWhen(data.finished_at, now) : "—"],
  ];
  if (data.from_database || data.to_database) {
    facts.push([
      "Databases",
      <span key="db" className="font-mono">
        {data.from_database || "—"} → {data.to_database || "—"}
      </span>,
    ]);
  }
  if (data.can_undo && data.undo_until) {
    facts.push([
      "Can be undone until",
      `${auditWhen(data.undo_until, now)}${daysLeft !== null ? ` (${daysLeft === 0 ? "today" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`})` : ""}`,
    ]);
  }

  return (
    <>
      <BackLink />
      <PageHeader
        eyebrow="Backups & restores"
        title={`${data.kind_label}${data.school ? ` · ${data.school.name}` : ""}`}
        description={
          data.school ? (
            <Link
              href={`/schools/${data.school.id}`}
              className="font-semibold text-success underline underline-offset-2"
            >
              Open {data.school.name}’s page
            </Link>
          ) : undefined
        }
        actions={
          canUndo &&
          school.data && (
            <Button variant="outline" className="text-danger" onClick={() => setUndoing(true)}>
              <Undo2 aria-hidden="true" /> Undo restore
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-6">
        <div role="status">
          <Outcome restore={data} />
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[22rem_1fr]">
          <Card aria-labelledby="restore-facts">
            <CardHeader>
              <CardTitle id="restore-facts">Details</CardTitle>
              <Badge tone={restoreTone(data.status)}>{data.status_label}</Badge>
            </CardHeader>
            <dl className="flex flex-col gap-4 font-sans">
              {facts.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <dt className="text-caption text-muted">{label}</dt>
                  <dd className="text-body-sm break-words text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card aria-labelledby="restore-log">
            <CardHeader>
              <CardTitle id="restore-log">Log</CardTitle>
            </CardHeader>
            <pre
              ref={box}
              role="log"
              aria-live="off"
              aria-label="Restore log"
              className="max-h-96 overflow-auto rounded-xl bg-ink-deep p-4 font-mono text-caption leading-relaxed whitespace-pre-wrap text-on-dark"
            >
              {log || "Waiting for the job to start…"}
            </pre>
          </Card>
        </div>
      </div>

      {school.data && (
        <UndoRestoreDialog
          restore={data}
          slug={school.data.slug}
          open={undoing}
          onOpenChange={setUndoing}
        />
      )}
    </>
  );
}

/** One restore, unarchive or drill, with its log; asked for every 2 seconds while it runs. */
export function RestorePage({ id }: { id: string }) {
  return (
    <RequiresPermission permission="databases.manage" title="Restore">
      {UUID.test(id) ? (
        <RestoreView id={id} />
      ) : (
        <div className="flex max-w-xl flex-col gap-4">
          <BackLink />
          <Alert tone="danger" role="alert" title="That restore doesn’t exist">
            Find it in the list instead.
          </Alert>
        </div>
      )}
    </RequiresPermission>
  );
}
