"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowRight, DatabaseBackup, RotateCcw, Search, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { DATABASE_TONES } from "@/features/schools/statuses";
import { bytes, count, stamp } from "@/lib/format";

import {
  useBackupAll,
  useDatabases,
  useLatestRollout,
  useMigrateSchool,
  useRetryFailed,
  useServers,
  useStartRollout,
  type DatabaseRow,
  type Rollout,
} from "./api";
import { filterDatabases, sortForAttention, type DatabaseFilters } from "./filter";

const DB_STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "healthy", label: "Healthy" },
  { value: "migrating", label: "Migrating" },
  { value: "migration_failed", label: "Migration failed" },
  { value: "restoring", label: "Restoring" },
  { value: "archived", label: "Archived" },
];

function RolloutCard({ rollout }: { rollout: Rollout | null | undefined }) {
  const retry = useRetryFailed();
  if (rollout === undefined) return <Skeleton className="h-56 rounded-2xl" />;
  if (rollout === null) {
    return (
      <Card aria-labelledby="rollout-heading">
        <CardHeader>
          <CardTitle id="rollout-heading">Migrations</CardTitle>
        </CardHeader>
        <p className="font-sans text-body-sm text-muted">
          No rollouts yet. Each deploy rolls new migrations out to every school by itself.
        </p>
      </Card>
    );
  }
  const percent = rollout.total ? Math.round((100 * rollout.done) / rollout.total) : 100;
  const running = rollout.status === "running";
  return (
    <Card aria-labelledby="rollout-heading">
      <CardHeader>
        <CardTitle id="rollout-heading">
          {rollout.release ? `Migration ${rollout.release} rollout` : "Migration rollout"}
        </CardTitle>
        <Badge tone={running ? "warning" : rollout.failed > 0 ? "danger" : "success"}>
          {running ? "Running" : rollout.failed > 0 ? `${rollout.failed} failed` : "Finished"}
        </Badge>
      </CardHeader>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <div
            role="progressbar"
            aria-label="Databases migrated"
            aria-valuemin={0}
            aria-valuemax={rollout.total}
            aria-valuenow={rollout.done}
            aria-valuetext={`${rollout.done} of ${rollout.total}`}
            className="h-3 flex-1 overflow-hidden rounded-full bg-surface-muted"
          >
            <div className="h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
          </div>
          <span className="font-sans text-title text-ink tabular-nums">
            {rollout.done} / {rollout.total}
          </span>
        </div>
        <p className="font-sans text-caption text-muted">
          Started {stamp(rollout.started_at)}
          {rollout.started_by ? ` by ${rollout.started_by}` : ""}
          {rollout.skipped > 0 ? ` · ${rollout.skipped} already up to date` : ""}
        </p>
        {rollout.failures.map((failure) => (
          <p
            key={failure.database}
            className="flex items-start gap-3 rounded-lg bg-danger-soft px-4 py-3 font-sans text-body-sm text-danger-ink"
          >
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0 break-words">
              <strong className="font-mono">{failure.database}</strong> failed
              {failure.error ? `: ${failure.error}` : ""}.{" "}
              {failure.stays_on &&
                `${failure.school} stays on ${failure.stays_on} until you retry.`}
            </span>
          </p>
        ))}
        {rollout.failed > 0 && !running && (
          <Button
            variant="brand"
            className="self-start"
            loading={retry.isPending}
            loadingText="Retrying…"
            onClick={() => retry.mutate(rollout.id)}
          >
            <RotateCcw aria-hidden="true" /> Retry failed
          </Button>
        )}
        {retry.isError && (
          <Alert tone="danger" role="alert">
            {retry.error.message}
          </Alert>
        )}
      </div>
    </Card>
  );
}

function ClustersCard() {
  const servers = useServers();
  return (
    <Card aria-labelledby="clusters-heading">
      <CardHeader>
        <CardTitle id="clusters-heading">Clusters</CardTitle>
      </CardHeader>
      {servers.isPending && <Skeleton className="h-28 rounded-xl" />}
      {servers.isError && (
        <p className="font-sans text-body-sm text-danger">We couldn’t load the clusters.</p>
      )}
      {servers.data && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {servers.data.map((server) => (
            <li
              key={server.name}
              className="flex flex-col gap-1 rounded-xl border border-line p-4 font-sans"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-body-sm font-bold text-ink">{server.name}</p>
                <Badge tone={server.accepting_new_schools ? "success" : "neutral"}>
                  {server.accepting_new_schools ? "Taking new schools" : "Full"}
                </Badge>
              </div>
              <p className="text-body-sm text-muted">
                {server.region || server.label} · {count(server.schools)}{" "}
                {server.schools === 1 ? "school database" : "school databases"}
              </p>
              {server.backups && <p className="text-caption text-muted">{server.backups}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RowAction({ row }: { row: DatabaseRow }) {
  const migrate = useMigrateSchool();
  if (row.status === "migration_failed") {
    return (
      <Button
        variant="outline"
        size="sm"
        loading={migrate.isPending}
        loadingText="Retrying…"
        onClick={() => migrate.mutate(row.school_id)}
      >
        Retry<span className="sr-only">{` ${row.database}`}</span>
      </Button>
    );
  }
  return (
    <Link
      href={`/schools/${row.school_id}`}
      className="inline-flex min-h-11 items-center font-sans text-body-sm font-bold text-success"
    >
      Open<span className="sr-only">{` ${row.school}`}</span>
    </Link>
  );
}

function DatabasesTable({ rows, currentRelease }: { rows: DatabaseRow[]; currentRelease: string }) {
  const th = "px-3 py-3 font-bold";
  const td = "px-3 py-4 align-middle text-body-sm text-ink";
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
        <caption className="sr-only">One database per school</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              Database
            </th>
            <th scope="col" className={th}>
              School
            </th>
            <th scope="col" className={th}>
              Cluster
            </th>
            <th scope="col" className={`${th} text-right`}>
              Size
            </th>
            <th scope="col" className={th}>
              Schema
            </th>
            <th scope="col" className={th}>
              Last backup
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.database} className="border-b border-line last:border-0">
              <td className={`${td} font-mono font-bold`}>{row.database}</td>
              <td className={td}>{row.school}</td>
              <td className={`${td} text-muted`}>{row.server}</td>
              <td className={`${td} text-right tabular-nums`}>{bytes(row.size_bytes)}</td>
              <td className={td}>
                {row.schema_version || "—"}
                {!row.up_to_date && row.status !== "archived" && currentRelease && (
                  <span className="block text-caption text-danger">behind {currentRelease}</span>
                )}
              </td>
              <td className={`${td} whitespace-nowrap`}>
                {row.last_backup_at ? stamp(row.last_backup_at) : "—"}
              </td>
              <td className={td}>
                <Badge tone={DATABASE_TONES[row.status]}>{row.status_label}</Badge>
              </td>
              <td className={`${td} text-right`}>
                <RowAction row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RolloutDialog({
  open,
  onOpenChange,
  release,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  release: string;
}) {
  const start = useStartRollout();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) start.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        size="sm"
        title="Roll out migrations?"
        description={`Every school database is brought up to ${release || "the latest schema"}, one at a time.`}
      >
        <DialogBody>
          {start.isError && (
            <Alert tone="danger" role="alert">
              {start.error.message}
            </Alert>
          )}
          <p className="font-sans text-body-sm text-ink">
            Deploys already do this. Use it after fixing a problem. A school whose migration fails
            isn’t served until it’s retried; the others carry on.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            loading={start.isPending}
            loadingText="Starting…"
            onClick={() => start.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            <ArrowRight aria-hidden="true" /> Roll out migration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Databases() {
  const databases = useDatabases();
  const rollout = useLatestRollout();
  const backupAll = useBackupAll();
  const [filters, setFilters] = useState<DatabaseFilters>({ q: "", server: "", status: "" });
  const [rolling, setRolling] = useState(false);

  const rows = databases.data
    ? sortForAttention(filterDatabases(databases.data.databases, filters))
    : [];
  const servers = [...new Set(databases.data?.databases.map((row) => row.server) ?? [])].sort();
  const running = rollout.data?.status === "running";

  return (
    <>
      <PageHeader
        eyebrow="Tenants / Databases"
        title="Tenant databases"
        description="One isolated database per school"
        actions={
          <>
            <Button asChild variant="ghost" className="text-success">
              <Link href="/backups">Backups &amp; restores</Link>
            </Button>
            <Button
              variant="outline"
              loading={backupAll.isPending}
              loadingText="Starting…"
              disabled={databases.data ? !databases.data.backups_configured : true}
              onClick={() => backupAll.mutate()}
            >
              <DatabaseBackup aria-hidden="true" /> Backup all
            </Button>
            <Button disabled={running} onClick={() => setRolling(true)}>
              <ArrowRight aria-hidden="true" />{" "}
              {running ? "Rollout running…" : "Roll out migration"}
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-6">
        {databases.data && !databases.data.backups_configured && (
          <Alert tone="warning" title="Backups aren’t set up">
            Only Render’s point-in-time recovery protects the databases. Set BACKUP_STORAGE and
            BACKUP_ENCRYPTION_KEY on the API to turn on nightly per-school backups.
          </Alert>
        )}
        {backupAll.isSuccess && (
          <Alert tone="success" role="status">
            {backupAll.data.queued} backups started. Each one shows under “Last backup” when it
            finishes.
          </Alert>
        )}
        {backupAll.isError && (
          <Alert tone="danger" role="alert">
            {backupAll.error.message}
          </Alert>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-2">
          <RolloutCard rollout={rollout.isError ? null : rollout.data} />
          <ClustersCard />
        </div>

        <Card className="flex flex-col gap-5" aria-label="Databases">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-80">
              <label htmlFor="db-search" className="sr-only">
                Search database or school
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                id="db-search"
                type="search"
                value={filters.q}
                onChange={(event) => setFilters((f) => ({ ...f, q: event.target.value }))}
                placeholder="Search database or school"
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="db-server" className="font-sans text-label text-muted">
                Cluster
              </label>
              <NativeSelect
                id="db-server"
                value={filters.server}
                onChange={(event) => setFilters((f) => ({ ...f, server: event.target.value }))}
                wrapperClassName="w-44"
              >
                <option value="">All</option>
                {servers.map((server) => (
                  <option key={server} value={server}>
                    {server}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="db-status" className="font-sans text-label text-muted">
                Status
              </label>
              <NativeSelect
                id="db-status"
                value={filters.status}
                onChange={(event) => setFilters((f) => ({ ...f, status: event.target.value }))}
                wrapperClassName="w-48"
              >
                {DB_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {databases.isPending && (
            <div role="status" aria-label="Loading databases" className="flex flex-col gap-3">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-14 rounded-lg" />
              ))}
            </div>
          )}
          {databases.isError && (
            <div className="flex flex-col items-start gap-4">
              <Alert tone="danger" role="alert" title="We couldn’t load the databases">
                {databases.error.message}
              </Alert>
              <Button variant="outline" onClick={() => void databases.refetch()}>
                Try again
              </Button>
            </div>
          )}
          {databases.data &&
            (rows.length > 0 ? (
              <DatabasesTable rows={rows} currentRelease={databases.data.current_release} />
            ) : (
              <p className="py-8 text-center font-sans text-body-sm text-muted">
                {databases.data.databases.length === 0
                  ? "No school databases yet."
                  : "No databases match these filters."}
              </p>
            ))}
          {databases.data && (
            <p className="font-sans text-caption text-muted" aria-live="polite">
              {rows.length === databases.data.databases.length
                ? `${count(rows.length)} ${rows.length === 1 ? "database" : "databases"}`
                : `Showing ${count(rows.length)} of ${count(databases.data.databases.length)} databases`}
              {databases.data.backups ? ` · Backups: ${databases.data.backups}` : ""}
            </p>
          )}
        </Card>
      </div>

      <RolloutDialog
        open={rolling}
        onOpenChange={setRolling}
        release={databases.data?.current_release ?? ""}
      />
    </>
  );
}

/** Screen 02/09: every school's database, schema rollouts and the clusters. */
export function DatabasesPage() {
  return (
    <RequiresPermission permission="databases.manage" title="Tenant databases">
      <Databases />
    </RequiresPermission>
  );
}
