"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { FieldSet } from "@repo/ui/field";
import { RadioCard } from "@repo/ui/radio-card";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/forms";

import {
  useChangeRole,
  useMemberAction,
  useRevokeInvitation,
  type Invitation,
  type Member,
  type MemberAction,
  type Role,
} from "./api";

// --- change role ------------------------------------------------------------------------------

function ChangeRoleForm({
  member,
  roles,
  onDone,
}: {
  member: Member;
  roles: Role[];
  onDone: () => void;
}) {
  const change = useChangeRole(member.id);
  const [role, setRole] = useState(member.role);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (role === member.role) {
      onDone();
      return;
    }
    change.mutate(role, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {change.isError && (
          <Alert tone="danger" role="alert">
            {change.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <FieldSet legend="Role">
          <div className="grid gap-3">
            {roles.map((option) => (
              <RadioCard
                key={option.role}
                name="member-role"
                value={option.role}
                checked={role === option.role}
                onChange={() => setRole(option.role)}
                title={option.label}
                description={option.can_do}
              />
            ))}
          </div>
        </FieldSet>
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
  member,
  roles,
  onOpenChange,
}: {
  member: Member | null;
  roles: Role[];
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={member !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="md"
        title={member ? `Change ${member.full_name}’s role` : "Change role"}
        description="The new role applies from their next page: what they can see and do changes straight away."
      >
        {member && (
          <ChangeRoleForm member={member} roles={roles} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

// --- deactivate, reactivate, unlock, reset 2-step ---------------------------------------------

const COPY: Record<
  MemberAction,
  { title: (name: string) => string; body: (name: string) => string; button: string; busy: string }
> = {
  deactivate: {
    title: (name) => `Deactivate ${name}?`,
    body: (name) =>
      `${name} is signed out everywhere at once and can’t sign in again. Everything they did stays in the audit log, and you can reactivate them later.`,
    button: "Deactivate",
    busy: "Deactivating…",
  },
  reactivate: {
    title: (name) => `Reactivate ${name}?`,
    body: (name) =>
      `${name} can sign in again with their password and authenticator app, with the role they had before.`,
    button: "Reactivate",
    busy: "Reactivating…",
  },
  unlock: {
    title: (name) => `Unlock ${name}?`,
    body: (name) =>
      `${name} was locked out after too many failed sign-ins. Unlocking lets them try again now instead of waiting 15 minutes.`,
    button: "Unlock",
    busy: "Unlocking…",
  },
  "reset-two-step": {
    title: (name) => `Reset ${name}’s 2-step?`,
    body: (name) =>
      `Use this when ${name} has lost their phone. Their authenticator stops working, they’re signed out everywhere, and we email them a link to set up a new one. The link works for 72 hours.`,
    button: "Reset 2-step",
    busy: "Resetting…",
  },
};

function ActionForm({
  member,
  action,
  onDone,
}: {
  member: Member;
  action: MemberAction;
  onDone: () => void;
}) {
  const run = useMemberAction(member.id, action);
  const copy = COPY[action];
  const danger = action === "deactivate" || action === "reset-two-step";
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run.mutate(undefined, { onSuccess: onDone });
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      {run.isError && (
        <DialogBody>
          <Alert tone="danger" role="alert">
            {run.error.message || FALLBACK_ERROR}
          </Alert>
        </DialogBody>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          variant={danger ? "danger" : "primary"}
          loading={run.isPending}
          loadingText={copy.busy}
        >
          {copy.button}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MemberActionDialog({
  target,
  onOpenChange,
}: {
  target: { member: Member; action: MemberAction } | null;
  onOpenChange: (open: boolean) => void;
}) {
  const copy = target ? COPY[target.action] : null;
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={target && copy ? copy.title(target.member.full_name) : "Are you sure?"}
        description={target && copy ? copy.body(target.member.full_name) : undefined}
      >
        {target && (
          <ActionForm
            key={`${target.member.id}-${target.action}`}
            member={target.member}
            action={target.action}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// --- revoke an invitation ---------------------------------------------------------------------

function RevokeForm({ invitation, onDone }: { invitation: Invitation; onDone: () => void }) {
  const revoke = useRevokeInvitation();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        revoke.mutate(invitation.id, { onSuccess: onDone });
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      {revoke.isError && (
        <DialogBody>
          <Alert tone="danger" role="alert">
            {revoke.error.message || FALLBACK_ERROR}
          </Alert>
        </DialogBody>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Keep it</Button>
        </DialogClose>
        <Button type="submit" variant="danger" loading={revoke.isPending} loadingText="Revoking…">
          Revoke invitation
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RevokeInvitationDialog({
  invitation,
  onOpenChange,
}: {
  invitation: Invitation | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={invitation !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title="Revoke this invitation?"
        description={
          invitation
            ? `The link we emailed to ${invitation.email} stops working. You can invite ${invitation.full_name} again later.`
            : undefined
        }
      >
        {invitation && <RevokeForm invitation={invitation} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
