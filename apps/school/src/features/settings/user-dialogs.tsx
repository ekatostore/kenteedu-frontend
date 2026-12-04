"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import {
  useBulkUserAction,
  useChangeUserRole,
  useUserAction,
  type BulkAction,
  type BulkActionResult,
  type Role,
  type SchoolUser,
  type UserAction,
} from "./api";

// --- change role ------------------------------------------------------------------------------

function ChangeRoleForm({
  user,
  roles,
  onDone,
}: {
  user: SchoolUser;
  roles: Role[];
  onDone: () => void;
}) {
  const change = useChangeUserRole();
  const [role, setRole] = useState(user.role.key);
  const chosen = roles.find((item) => item.key === role);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (role === user.role.key) {
      onDone();
      return;
    }
    change.mutate({ id: user.id, role }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {change.isError && (
          <Alert tone="danger" role="alert">
            {change.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Field
          label="Role"
          hint={chosen ? `${chosen.data_scope_label}. ${chosen.description}`.trim() : undefined}
        >
          {(control) => (
            <NativeSelect
              {...control}
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              {roles.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <p className="font-sans text-body-sm text-muted">
          They’re signed out everywhere, and the new role applies when they sign in again.
        </p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={change.isPending} loadingText="Saving…">
          Change role
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ChangeRoleDialog({
  user,
  roles,
  onOpenChange,
}: {
  user: SchoolUser | null;
  roles: Role[];
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={user !== null} onOpenChange={onOpenChange}>
      <DialogContent size="sm" title={user ? `Change ${user.full_name}’s role` : "Change role"}>
        {user && (
          <ChangeRoleForm
            key={user.id}
            user={user}
            roles={roles}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// --- one person: suspend, reactivate, reset password or two-step, resend invitation -------------

const COPY: Record<
  UserAction,
  {
    title: (name: string) => string;
    body: (name: string) => string;
    button: string;
    busy: string;
    done: string;
    danger?: boolean;
  }
> = {
  suspend: {
    title: (name) => `Suspend ${name}?`,
    body: (name) =>
      `${name} is signed out everywhere at once and can’t sign in until you reactivate them. Nothing they did is deleted.`,
    button: "Suspend",
    busy: "Suspending…",
    done: "suspended",
    danger: true,
  },
  reactivate: {
    title: (name) => `Reactivate ${name}?`,
    body: (name) => `${name} can sign in again, with the role they had before.`,
    button: "Reactivate",
    busy: "Reactivating…",
    done: "reactivated",
  },
  "reset-password": {
    title: (name) => `Send ${name} a password reset?`,
    body: (name) =>
      `${name} gets a link by email (or a code by SMS) to choose a new password. Their current password keeps working until they do.`,
    button: "Send reset",
    busy: "Sending…",
    done: "sent a password reset",
  },
  "reset-two-step": {
    title: (name) => `Reset ${name}’s two-step?`,
    body: (name) =>
      `Use this when ${name} has lost their phone. Two-step is switched off and they’re signed out; they set it up again at their next sign-in.`,
    button: "Reset two-step",
    busy: "Resetting…",
    done: "had two-step reset",
    danger: true,
  },
  "resend-invitation": {
    title: (name) => `Send ${name}’s invitation again?`,
    body: (name) =>
      `${name} gets a new link, and the old one stops working. The link lasts 72 hours.`,
    button: "Resend invitation",
    busy: "Sending…",
    done: "sent a new invitation",
  },
};

function ActionForm({
  user,
  action,
  onDone,
}: {
  user: SchoolUser;
  action: UserAction;
  onDone: (message: string) => void;
}) {
  const run = useUserAction();
  const [reason, setReason] = useState("");
  const copy = COPY[action];

  function submit(event: FormEvent) {
    event.preventDefault();
    run.mutate(
      { id: user.id, action, reason },
      {
        onSuccess: (result) => {
          const how = result.sent_by ? ` (by ${result.sent_by})` : "";
          onDone(`${user.full_name} ${copy.done}${how}.`);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      {(run.isError || action === "suspend") && (
        <DialogBody>
          {run.isError && (
            <Alert tone="danger" role="alert">
              {run.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          {action === "suspend" && (
            <Field label="Reason" optional hint="Kept with their account and in the audit log">
              {(control) => (
                <Input
                  {...control}
                  maxLength={200}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              )}
            </Field>
          )}
        </DialogBody>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          variant={copy.danger ? "danger" : "primary"}
          loading={run.isPending}
          loadingText={copy.busy}
        >
          {copy.button}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function UserActionDialog({
  target,
  onOpenChange,
  onDone,
}: {
  target: { user: SchoolUser; action: UserAction } | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const copy = target ? COPY[target.action] : null;
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={target && copy ? copy.title(target.user.full_name) : "Are you sure?"}
        description={target && copy ? copy.body(target.user.full_name) : undefined}
      >
        {target && (
          <ActionForm
            key={`${target.user.id}-${target.action}`}
            user={target.user}
            action={target.action}
            onDone={(message) => {
              onDone(message);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// --- several people ---------------------------------------------------------------------------

export const BULK_COPY: Record<
  BulkAction,
  { label: string; title: string; body: string; busy: string; danger?: boolean }
> = {
  reset_password: {
    label: "Reset password",
    title: "Send password resets?",
    body: "Each person gets a link by email (or a code by SMS) to choose a new password.",
    busy: "Sending…",
  },
  resend_invitation: {
    label: "Resend invitation",
    title: "Send the invitations again?",
    body: "Each invited person gets a new link; the old ones stop working.",
    busy: "Sending…",
  },
  reactivate: {
    label: "Reactivate",
    title: "Reactivate these people?",
    body: "They can sign in again, with the roles they had before.",
    busy: "Reactivating…",
  },
  suspend: {
    label: "Suspend",
    title: "Suspend these people?",
    body: "They’re signed out everywhere and can’t sign in until reactivated. Nothing is deleted.",
    busy: "Suspending…",
    danger: true,
  },
};

function BulkResults({
  result,
  names,
}: {
  result: BulkActionResult;
  names: ReadonlyMap<string, string>;
}) {
  const failed = result.results.filter((item) => !item.ok);
  return (
    <div className="flex flex-col gap-3">
      <Alert tone={failed.length === 0 ? "success" : "warning"} role="status">
        {failed.length === 0
          ? `Done for all ${result.done}.`
          : `Done for ${result.done}. ${failed.length} couldn’t be changed:`}
      </Alert>
      {failed.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 ps-5 font-sans text-body-sm text-ink">
          {failed.map((item) => (
            <li
              key={item.id}
            >{`${names.get(item.id) ?? "Someone"}: ${item.error || FALLBACK_ERROR}`}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BulkForm({
  action,
  users,
  onFinished,
}: {
  action: BulkAction;
  users: SchoolUser[];
  onFinished: () => void;
}) {
  const run = useBulkUserAction();
  const copy = BULK_COPY[action];
  const names = new Map(users.map((user) => [user.id, user.full_name]));

  if (run.isSuccess) {
    return (
      <>
        <DialogBody>
          <BulkResults result={run.data} names={names} />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button>Done</Button>
          </DialogClose>
        </DialogFooter>
      </>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // The selection is cleared once it's done; the results stay here to read.
        run.mutate({ action, ids: users.map((user) => user.id) }, { onSuccess: onFinished });
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <DialogBody>
        {run.isError && (
          <Alert tone="danger" role="alert">
            {run.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto font-sans text-body-sm text-ink">
          {users.map((user) => (
            <li key={user.id}>{`${user.full_name} · ${user.role.name}`}</li>
          ))}
        </ul>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          variant={copy.danger ? "danger" : "primary"}
          loading={run.isPending}
          loadingText={copy.busy}
        >
          {`${copy.label} (${users.length})`}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BulkActionDialog({
  target,
  onOpenChange,
  onFinished,
}: {
  target: { action: BulkAction; users: SchoolUser[] } | null;
  onOpenChange: (open: boolean) => void;
  onFinished: () => void;
}) {
  const copy = target ? BULK_COPY[target.action] : null;
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent size="sm" title={copy?.title ?? "Are you sure?"} description={copy?.body}>
        {target && (
          <BulkForm
            key={`${target.action}-${target.users.length}`}
            action={target.action}
            users={target.users}
            onFinished={onFinished}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
