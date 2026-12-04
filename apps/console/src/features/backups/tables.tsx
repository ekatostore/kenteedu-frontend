"use client";

import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import Link from "next/link";

import { auditWhen } from "@/features/audit/filters";
import { bytes, count } from "@/lib/format";

import type { Backup, Restore } from "./api";
import { restorePath } from "./dialogs";
import { backupTone, canRestoreFrom, restoreTone } from "./filters";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-top text-body-sm text-ink";
const head = "border-b border-line text-micro tracking-[0.08em] text-muted uppercase";

function SchoolCell({ school }: { school: { id: string; name: string } | null }) {
  if (!school) return <span className="font-semibold">Platform database</span>;
  return (
    <Link
      href={`/schools/${school.id}`}
      className="font-semibold underline-offset-2 hover:underline"
    >
      {school.name}
    </Link>
  );
}

/** Backups, newest first. `onRestore` is null for people who can't restore. */
export function BackupsTable({
  rows,
  showSchool,
  onRestore,
  now,
}: {
  rows: Backup[];
  showSchool: boolean;
  onRestore: ((backup: Backup) => void) | null;
  now: Date;
}) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
        <caption className="sr-only">Backups, newest first</caption>
        <thead>
          <tr className={head}>
            <th scope="col" className={th}>
              Started
            </th>
            {showSchool && (
              <th scope="col" className={th}>
                Database
              </th>
            )}
            <th scope="col" className={th}>
              Kind
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={`${th} text-right`}>
              Size
            </th>
            <th scope="col" className={th}>
              Contents
            </th>
            <th scope="col" className={th}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((backup) => (
            <tr key={backup.id} className="border-b border-line last:border-0">
              <td className={`${td} whitespace-nowrap`}>
                <time dateTime={backup.started_at}>{auditWhen(backup.started_at, now)}</time>
                <span className="block text-caption text-muted">{backup.requested_by}</span>
              </td>
              {showSchool && (
                <td className={td}>
                  <SchoolCell school={backup.school} />
                  <span className="block font-mono text-caption text-muted">{backup.database}</span>
                </td>
              )}
              <td className={td}>{backup.kind_label}</td>
              <td className={td}>
                <Badge tone={backupTone(backup.status)}>{backup.status_label}</Badge>
                {backup.status === "failed" && backup.error && (
                  <span className="mt-1 block max-w-72 text-caption text-danger">
                    {backup.error}
                  </span>
                )}
              </td>
              <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                {bytes(backup.size_bytes)}
              </td>
              <td className={`${td} text-ink-soft`}>
                {backup.tables !== null && backup.rows !== null
                  ? `${count(backup.tables)} tables · ${count(backup.rows)} rows`
                  : "—"}
                {backup.verified_at && (
                  <span className="block text-caption text-success">Checked after writing</span>
                )}
              </td>
              <td className={`${td} text-right`}>
                {onRestore && canRestoreFrom(backup) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    onClick={() => onRestore(backup)}
                  >
                    Restore
                    <span className="sr-only">{` from the backup of ${auditWhen(backup.started_at, now)}`}</span>
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Restores, unarchives and drills, newest first; each opens its own page with the log. */
export function RestoresTable({
  rows,
  showSchool,
  now,
}: {
  rows: Restore[];
  showSchool: boolean;
  now: Date;
}) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[48rem] border-collapse text-left font-sans">
        <caption className="sr-only">Restores and drills, newest first</caption>
        <thead>
          <tr className={head}>
            <th scope="col" className={th}>
              Started
            </th>
            {showSchool && (
              <th scope="col" className={th}>
                School
              </th>
            )}
            <th scope="col" className={th}>
              Kind
            </th>
            <th scope="col" className={th}>
              From the backup of
            </th>
            <th scope="col" className={th}>
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((restore) => (
            <tr key={restore.id} className="border-b border-line last:border-0">
              <td className={`${td} whitespace-nowrap`}>
                <Link
                  href={restorePath(restore.id)}
                  className="font-semibold text-success underline-offset-2 hover:underline"
                >
                  <time dateTime={restore.started_at}>{auditWhen(restore.started_at, now)}</time>
                </Link>
                <span className="block text-caption text-muted">{restore.requested_by}</span>
              </td>
              {showSchool && (
                <td className={td}>
                  <SchoolCell school={restore.school} />
                </td>
              )}
              <td className={td}>{restore.kind_label}</td>
              <td className={`${td} whitespace-nowrap`}>
                {auditWhen(restore.backup.started_at, now)}
              </td>
              <td className={td}>
                <Badge tone={restoreTone(restore.status)}>{restore.status_label}</Badge>
                {restore.can_undo && (
                  <span className="mt-1 block text-caption text-muted">Can be undone</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
