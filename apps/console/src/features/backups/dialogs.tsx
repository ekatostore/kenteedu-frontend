"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { auditWhen } from "@/features/audit/filters";
import { bytes, count } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import {
  useArchiveSchool,
  usePurgeSchool,
  useRestoreBackup,
  useUndoRestore,
  useUnarchiveSchool,
  type Backup,
  type Restore,
} from "./api";
import { confirmMatches } from "./filters";

export function restorePath(id: string): string {
  return `/backups/restores/${id}`;
}

export interface SchoolRef {
  id: string;
  name: string;
  slug: string;
}

/**
 * Every step here can't be taken back casually, so the person types the school's
 * subdomain, as the API asks. The button stays off until it matches.
 */
function TypedConfirmForm({
  slug,
  body,
  extra,
  button,
  busy,
  pending,
  error,
  danger = true,
  onConfirm,
}: {
  slug: string;
  body: ReactNode;
  extra?: ReactNode;
  button: string;
  busy: string;
  pending: boolean;
  error: Error | null;
  danger?: boolean;
  onConfirm: (typed: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const matches = confirmMatches(typed, slug);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!matches) {
      setProblem(`Type ${slug} exactly to confirm.`);
      return;
    }
    setProblem(null);
    onConfirm(typed.trim().toLowerCase());
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {error && (
          <Alert tone="danger" role="alert">
            {error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="flex flex-col gap-3 font-sans text-body-sm text-ink">{body}</div>
        {extra}
        <Field label={`Type ${slug} to confirm`} error={problem ?? undefined}>
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="font-mono"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          )}
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          variant={danger ? "danger" : "brand"}
          loading={pending}
          loadingText={busy}
          aria-disabled={!matches || undefined}
        >
          {button}
        </Button>
      </DialogFooter>
    </form>
  );
}

// --- restore a backup ----------------------------------------------------------------------------

function RestoreForm({ backup, school }: { backup: Backup; school: SchoolRef }) {
  const router = useRouter();
  const restore = useRestoreBackup(backup.id);
  const [safety, setSafety] = useState(true);
  return (
    <TypedConfirmForm
      slug={school.slug}
      button="Restore school"
      busy="Starting…"
      pending={restore.isPending}
      error={restore.error}
      body={
        <>
          <p>
            {school.name} goes back to how it was at <strong>{auditWhen(backup.started_at)}</strong>
            {backup.rows !== null
              ? ` (${count(backup.rows)} rows, ${bytes(backup.size_bytes)})`
              : ""}
            . Anything entered since then is not in the restored copy.
          </p>
          <p>
            While it runs (usually a few minutes) the school shows “We’re updating…” and nobody can
            sign in. The current database is kept for 7 days, so you can undo the restore.
          </p>
        </>
      }
      extra={
        <Checkbox
          label="Back up the current database first"
          description="Leave this on unless the current database is too broken to read. If this backup fails, nothing is restored."
          checked={safety}
          onChange={(event) => setSafety(event.target.checked)}
        />
      }
      onConfirm={(typed) =>
        restore.mutate(
          { confirm_slug: typed, safety_backup: safety },
          { onSuccess: (started) => router.push(restorePath(started.id)) },
        )
      }
    />
  );
}

export function RestoreDialog({
  backup,
  onOpenChange,
}: {
  backup: Backup | null;
  onOpenChange: (open: boolean) => void;
}) {
  const school = backup?.school ?? null;
  return (
    <Dialog open={backup !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="md"
        title={school ? `Restore ${school.name} from this backup?` : "Restore from this backup?"}
        description="Only a Platform Super Admin can restore a school."
      >
        {backup && school && <RestoreForm key={backup.id} backup={backup} school={school} />}
      </DialogContent>
    </Dialog>
  );
}

// --- undo a restore ------------------------------------------------------------------------------

export function UndoRestoreDialog({
  restore,
  slug,
  open,
  onOpenChange,
}: {
  restore: Restore;
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const undo = useUndoRestore(restore.id);
  const name = restore.school?.name ?? "the school";
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) undo.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent size="md" title="Undo this restore?">
        {open && (
          <TypedConfirmForm
            slug={slug}
            button="Undo restore"
            busy="Switching back…"
            pending={undo.isPending}
            error={undo.error}
            body={
              <p>
                {name} switches back to the database it used before the restore (
                <span className="font-mono">{restore.from_database}</span>). Anything entered since
                the restore is lost.
              </p>
            }
            onConfirm={(typed) => undo.mutate(typed, { onSuccess: () => onOpenChange(false) })}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// --- archive, unarchive, purge --------------------------------------------------------------------

export function ArchiveDialog({
  school,
  open,
  onOpenChange,
  onArchiving,
}: {
  school: SchoolRef;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onArchiving: () => void;
}) {
  const archive = useArchiveSchool(school.id);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) archive.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent size="md" title={`Archive ${school.name}?`}>
        {open && (
          <TypedConfirmForm
            slug={school.slug}
            button="Archive school"
            busy="Starting…"
            pending={archive.isPending}
            error={archive.error}
            body={
              <>
                <p>
                  We take a final backup, check it by restoring it into a scratch database, and only
                  then remove the school’s database. If the backup or the check fails, nothing is
                  removed.
                </p>
                <p>
                  The school can be brought back from that backup with Unarchive. Its backups can be
                  deleted for good 90 days after archiving.
                </p>
              </>
            }
            onConfirm={(typed) =>
              archive.mutate(typed, {
                onSuccess: () => {
                  onArchiving();
                  onOpenChange(false);
                },
              })
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function UnarchiveDialog({
  school,
  open,
  onOpenChange,
}: {
  school: SchoolRef;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const unarchive = useUnarchiveSchool(school.id);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) unarchive.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent size="md" title={`Unarchive ${school.name}?`}>
        {open && (
          <TypedConfirmForm
            slug={school.slug}
            danger={false}
            button="Unarchive school"
            busy="Starting…"
            pending={unarchive.isPending}
            error={unarchive.error}
            body={
              <p>
                We restore the school’s final backup into a new database. It comes back suspended,
                so nobody can sign in until someone reactivates it.
              </p>
            }
            onConfirm={(typed) =>
              unarchive.mutate(typed, {
                onSuccess: (started) => router.push(restorePath(started.id)),
              })
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function PurgeDialog({
  school,
  open,
  onOpenChange,
}: {
  school: SchoolRef;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const purge = usePurgeSchool(school.id);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) purge.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent size="md" title={`Delete ${school.name} for good?`}>
        {open && (
          <TypedConfirmForm
            slug={school.slug}
            button="Delete for good"
            busy="Deleting…"
            pending={purge.isPending}
            error={purge.error}
            body={
              <>
                <p>
                  Every backup of {school.name}, including the final one, is deleted from storage,
                  and the school is removed from the console. This can’t be undone.
                </p>
                <p>The audit log keeps a record that it happened.</p>
              </>
            }
            onConfirm={(typed) => purge.mutate(typed, { onSuccess: () => router.push("/schools") })}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
