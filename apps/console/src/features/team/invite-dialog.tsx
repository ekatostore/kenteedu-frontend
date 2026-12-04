"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { RadioCard } from "@repo/ui/radio-card";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/forms";

import { useInvite, type Invitation, type Member, type Role } from "./api";
import { validateInvite, type InviteErrors, type InviteValues } from "./members";

function InviteForm({
  roles,
  members,
  onDone,
}: {
  roles: Role[];
  members: Member[];
  onDone: (invitation: Invitation) => void;
}) {
  const invite = useInvite();
  const [values, setValues] = useState<InviteValues>({ full_name: "", email: "", role: "" });
  const [errors, setErrors] = useState<InviteErrors>({});
  const [problem, setProblem] = useState<string | null>(null);

  const set = (field: keyof InviteValues, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateInvite(values, members);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    invite.mutate(
      {
        full_name: values.full_name.trim(),
        email: values.email.trim().toLowerCase(),
        role: values.role,
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          if (!(error instanceof ApiError)) {
            setProblem(FALLBACK_ERROR);
            return;
          }
          const fields: InviteErrors = {};
          for (const field of ["full_name", "email", "role"] as const) {
            const message = error.fieldErrors[field]?.[0];
            if (message) fields[field] = message;
          }
          setErrors(fields);
          setProblem(Object.keys(fields).length > 0 ? null : error.message || FALLBACK_ERROR);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={errors.full_name}>
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={values.full_name}
                onChange={(event) => set("full_name", event.target.value)}
              />
            )}
          </Field>
          <Field label="Work email" required error={errors.email}>
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="off"
                spellCheck={false}
                value={values.email}
                onChange={(event) => set("email", event.target.value)}
              />
            )}
          </Field>
        </div>
        <FieldSet legend="Role" required error={errors.role}>
          <div className="grid gap-3 sm:grid-cols-2">
            {roles.map((role) => (
              <RadioCard
                key={role.role}
                name="invite-role"
                value={role.role}
                checked={values.role === role.role}
                onChange={() => set("role", role.role)}
                title={role.label}
                description={role.can_do}
              />
            ))}
          </div>
        </FieldSet>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={invite.isPending} loadingText="Sending…">
          Send invitation
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Invite someone to run the platform (02/10). They get an email with a one-time link to
 * choose a password and set up their authenticator; it works for 72 hours.
 */
export function InviteDialog({
  open,
  onOpenChange,
  roles,
  members,
  onInvited,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: Role[];
  members: Member[];
  onInvited: (invitation: Invitation) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="md"
        title="Invite a team member"
        description="We’ll email them a link to set a password and an authenticator app. The link works once, for 72 hours."
      >
        {open && (
          <InviteForm
            roles={roles}
            members={members}
            onDone={(invitation) => {
              onInvited(invitation);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
