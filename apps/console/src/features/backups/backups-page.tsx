"use client";

import { Alert } from "@repo/ui/alert";
import { Card } from "@repo/ui/card";
import { cn } from "@repo/ui/cn";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { auditWhen } from "@/features/audit/filters";
import { useSession } from "@/features/auth/session";

import {
  BACKUP_KINDS,
  BACKUP_STATUSES,
  PAGE_SIZE,
  RESTORE_KINDS,
  useBackups,
  useBackupsStatus,
  useRestores,
  type Backup,
} from "./api";
import { RestoreDialog } from "./dialogs";
import { backupsPageFrom, backupsSearch, type BackupsView } from "./filters";
import { BackupsTable, RestoresTable } from "./tables";

const KIND_LABELS: Record<string, string> = {
  scheduled: "Nightly",
  manual: "Manual",
  pre_restore: "Before a restore",
  archive: "Archive",
  restore: "Restore",
  unarchive: "Unarchive",
  drill: "Restore drill",
};

const STATUS_LABELS: Record<string, string> = {
  running: "Running",
  succeeded: "Succeeded",
  failed: "Failed",
  deleted: "Deleted (past retention)",
};

function StatusCards({ now }: { now: Date }) {
  const status = useBackupsStatus();
  if (status.isPending) {
    return (
      <div className="grid gap-5 md:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (status.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the backup status">
        {status.error.message}
      </Alert>
    );
  }
  const { configured, storage, last_night: night, last_drill: drill } = status.data;
  return (
    <>
      {!configured && (
        <Alert tone="warning" title="Backups aren’t set up">
          Set BACKUP_STORAGE, the bucket details and BACKUP_ENCRYPTION_KEY on the API (Render) to
          turn on nightly per-school backups. Until then only Render’s own recovery covers the
          databases.
        </Alert>
      )}
      <div className="grid gap-5 md:grid-cols-3">
        <StatCard
          label="Storage"
          value={configured ? "Encrypted" : "Not set up"}
          detail={storage}
          bar={configured ? "green" : "red"}
        />
        <StatCard
          label="Last night (02:00)"
          value={
            night.started_at
              ? `${night.succeeded} ok${night.failed ? ` · ${night.failed} failed` : ""}`
              : "—"
          }
          detail={
            night.started_at
              ? `${night.running ? `${night.running} still running · ` : ""}started ${auditWhen(night.started_at, now)}`
              : "No nightly backup yet"
          }
          bar={night.failed ? "red" : "green"}
        />
        <StatCard
          label="Last restore drill"
          value={drill ? drill.status_label : "None yet"}
          detail={
            drill
              ? `${drill.school?.name ?? "Platform"} · ${auditWhen(drill.started_at, now)}`
              : "Drills restore one school into a scratch database every Sunday."
          }
          bar={drill?.status === "failed" ? "red" : drill ? "green" : "ink"}
        />
      </div>
    </>
  );
}

function Tabs({ view, search }: { view: BackupsView; search: (view: BackupsView) => string }) {
  const pathname = usePathname();
  const tabs: { key: BackupsView; label: string }[] = [
    { key: "backups", label: "Backups" },
    { key: "restores", label: "Restores & drills" },
  ];
  return (
    <nav aria-label="Backups" className="tab-strip">
      <ul className="flex min-w-max gap-2">
        {tabs.map((tab) => (
          <li key={tab.key}>
            <Link
              href={`${pathname}${search(tab.key)}`}
              scroll={false}
              aria-current={tab.key === view ? "page" : undefined}
              className={cn(
                "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                tab.key === view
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

function BackupsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { staff } = useSession();
  const {
    view,
    backups: backupFilters,
    restores: restoreFilters,
  } = backupsPageFrom(new URLSearchParams(params.toString()));
  const [now] = useState(() => new Date());
  const [restoring, setRestoring] = useState<Backup | null>(null);
  const backups = useBackups(backupFilters);
  const restores = useRestores(restoreFilters);
  const superAdmin = staff.role === "super_admin";

  const school = backupFilters.school;
  const oneSchool = school !== "" && school !== "platform";
  const schoolName =
    backups.data?.results.find((row) => row.school?.id === school)?.school?.name ??
    restores.data?.results.find((row) => row.school?.id === school)?.school?.name;

  const go = (next: string) => router.replace(`${pathname}${next}`, { scroll: false });
  const updateBackups = (change: Partial<typeof backupFilters>) =>
    go(backupsSearch("backups", { ...backupFilters, page: 1, ...change }));
  const updateRestores = (change: Partial<typeof restoreFilters>) =>
    go(backupsSearch("restores", { ...restoreFilters, page: 1, ...change }));
  const tabSearch = (next: BackupsView) =>
    backupsSearch(next, { school, kind: "", status: "", page: 1 });

  return (
    <>
      <Link
        href="/databases"
        className="mb-5 inline-flex min-h-11 items-center gap-2 font-sans text-body-sm font-bold text-success"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> Tenant databases
      </Link>
      <PageHeader
        eyebrow="Tenants / Databases"
        title="Backups & restores"
        description="Encrypted backups of every school’s database and the platform’s. A restore keeps the replaced database for 7 days, so it can be undone."
      />

      <div className="flex flex-col gap-6">
        <StatusCards now={now} />

        <Card
          className="flex flex-col gap-5"
          aria-label={view === "backups" ? "Backups" : "Restores and drills"}
        >
          <Tabs view={view} search={tabSearch} />

          <div className="flex flex-wrap items-center gap-3">
            {oneSchool ? (
              <p className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-muted pr-1 pl-4 font-sans text-body-sm text-ink">
                {schoolName ? `${schoolName} only` : "One school only"}
                <Link
                  href={`${pathname}${backupsSearch(view, { school: "", kind: "", status: "", page: 1 })}`}
                  scroll={false}
                  className="hover-tint inline-flex size-9 items-center justify-center rounded-full"
                >
                  <X aria-hidden="true" className="size-4" />
                  <span className="sr-only">Show every database</span>
                </Link>
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <label htmlFor="backups-school" className="font-sans text-label text-muted">
                  Database
                </label>
                <NativeSelect
                  id="backups-school"
                  value={school}
                  onChange={(event) =>
                    view === "backups"
                      ? updateBackups({ school: event.target.value })
                      : updateRestores({ school: event.target.value })
                  }
                  wrapperClassName="w-48"
                >
                  <option value="">All</option>
                  <option value="platform">Platform only</option>
                </NativeSelect>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label htmlFor="backups-kind" className="font-sans text-label text-muted">
                Kind
              </label>
              <NativeSelect
                id="backups-kind"
                value={view === "backups" ? backupFilters.kind : restoreFilters.kind}
                onChange={(event) =>
                  view === "backups"
                    ? updateBackups({ kind: event.target.value })
                    : updateRestores({ kind: event.target.value })
                }
                wrapperClassName="w-48"
              >
                <option value="">All</option>
                {(view === "backups" ? BACKUP_KINDS : RESTORE_KINDS).map((kind) => (
                  <option key={kind} value={kind}>
                    {KIND_LABELS[kind] ?? kind}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {view === "backups" && (
              <div className="flex items-center gap-2">
                <label htmlFor="backups-status" className="font-sans text-label text-muted">
                  Status
                </label>
                <NativeSelect
                  id="backups-status"
                  value={backupFilters.status}
                  onChange={(event) => updateBackups({ status: event.target.value })}
                  wrapperClassName="w-56"
                >
                  <option value="">All</option>
                  {BACKUP_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status] ?? status}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </div>

          {view === "backups" ? (
            <>
              {backups.isPending && (
                <div role="status" aria-label="Loading backups" className="flex flex-col gap-3">
                  {[0, 1, 2, 3].map((key) => (
                    <Skeleton key={key} className="h-14 rounded-lg" />
                  ))}
                </div>
              )}
              {backups.isError && (
                <Alert tone="danger" role="alert" title="We couldn’t load the backups">
                  {backups.error.message}
                </Alert>
              )}
              {backups.data &&
                (backups.data.results.length > 0 ? (
                  <div aria-busy={backups.isPlaceholderData || undefined}>
                    <BackupsTable
                      rows={backups.data.results}
                      showSchool={!oneSchool}
                      onRestore={superAdmin ? setRestoring : null}
                      now={now}
                    />
                  </div>
                ) : (
                  <p className="py-8 text-center font-sans text-body-sm text-muted">
                    No backups match.
                  </p>
                ))}
              {backups.data && backups.data.count > 0 && (
                <Pagination
                  page={backups.data.page}
                  pageSize={backups.data.page_size || PAGE_SIZE}
                  count={backups.data.count}
                  totalPages={backups.data.total_pages}
                  noun={backups.data.count === 1 ? "backup" : "backups"}
                  onPageChange={(page) => updateBackups({ page })}
                />
              )}
            </>
          ) : (
            <>
              {restores.isPending && (
                <div role="status" aria-label="Loading restores" className="flex flex-col gap-3">
                  {[0, 1, 2].map((key) => (
                    <Skeleton key={key} className="h-14 rounded-lg" />
                  ))}
                </div>
              )}
              {restores.isError && (
                <Alert tone="danger" role="alert" title="We couldn’t load the restores">
                  {restores.error.message}
                </Alert>
              )}
              {restores.data &&
                (restores.data.results.length > 0 ? (
                  <div aria-busy={restores.isPlaceholderData || undefined}>
                    <RestoresTable rows={restores.data.results} showSchool={!oneSchool} now={now} />
                  </div>
                ) : (
                  <p className="py-8 text-center font-sans text-body-sm text-muted">
                    No restores or drills yet.
                  </p>
                ))}
              {restores.data && restores.data.count > 0 && (
                <Pagination
                  page={restores.data.page}
                  pageSize={restores.data.page_size || PAGE_SIZE}
                  count={restores.data.count}
                  totalPages={restores.data.total_pages}
                  noun={restores.data.count === 1 ? "restore" : "restores"}
                  onPageChange={(page) => updateRestores({ page })}
                />
              )}
            </>
          )}
        </Card>

        {superAdmin ? (
          <p className="font-sans text-caption text-muted">
            The platform database is restored with the restore_backup command on Render, not from
            here (docs/phase-11-backups.md).
          </p>
        ) : (
          <Alert tone="info">Only a Platform Super Admin can restore a school.</Alert>
        )}
      </div>

      <RestoreDialog backup={restoring} onOpenChange={(open) => !open && setRestoring(null)} />
    </>
  );
}

/** Backups, restores and drills (Phase 11), opened from Tenant databases and a school's page. */
export function BackupsPage() {
  return (
    <RequiresPermission permission="databases.manage" title="Backups & restores">
      <BackupsContent />
    </RequiresPermission>
  );
}
