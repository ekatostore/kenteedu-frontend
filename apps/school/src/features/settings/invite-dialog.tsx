"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Textarea } from "@repo/ui/textarea";
import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { isGhanaPhone } from "@/lib/phone";

import { useBulkInvite, useInvite, type BulkInviteResult, type Role } from "./api";
import { parseList, type PastedRow } from "./paste-list";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Mode = "one" | "several";

interface Options {
  send_email: boolean;
  send_sms: boolean;
  require_two_step: boolean;
}

function DeliveryOptions({
  options,
  onChange,
}: {
  options: Options;
  onChange: (options: Options) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Checkbox
        checked={options.send_email}
        onChange={(event) => onChange({ ...options, send_email: event.target.checked })}
        label="Send invitation by email"
      />
      <Checkbox
        checked={options.send_sms}
        onChange={(event) => onChange({ ...options, send_sms: event.target.checked })}
        label="Send invitation by SMS"
      />
      <Checkbox
        checked={options.require_two_step}
        onChange={(event) => onChange({ ...options, require_two_step: event.target.checked })}
        label="Require two-step verification"
        description="School admins always need it."
      />
      <p className="font-sans text-body-sm text-muted">
        The link expires in 72 hours. You can resend it from the Users tab.
      </p>
    </div>
  );
}

function RoleSelect({
  label,
  roles,
  value,
  error,
  hint,
  onChange,
}: {
  label: string;
  roles: Role[];
  value: string;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} required error={error} hint={hint}>
      {(control) => (
        <NativeSelect {...control} value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Choose a role…</option>
          {roles.map((role) => (
            <option key={role.key} value={role.key}>
              {role.name}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}

type OneErrors = Partial<Record<"full_name" | "identifier" | "role" | "delivery", string>>;

function OnePerson({
  roles,
  options,
  onOptions,
  onDone,
}: {
  roles: Role[];
  options: Options;
  onOptions: (options: Options) => void;
  onDone: (message: string) => void;
}) {
  const invite = useInvite();
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<OneErrors>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: OneErrors = {};
    const name = fullName.trim().replace(/\s+/g, " ");
    const contact = identifier.trim();
    if (name.length < 2) found.full_name = "Enter their full name.";
    const isEmail = contact.includes("@");
    if (isEmail ? !EMAIL.test(contact) : !isGhanaPhone(contact)) {
      found.identifier = "Enter an email address or a Ghana phone number.";
    }
    if (!role) found.role = "Choose a role.";
    if (!options.send_email && !options.send_sms) {
      found.delivery = "Choose email, SMS or both.";
    } else if (!found.identifier && isEmail && !options.send_email) {
      found.delivery = "This person only has an email address, so send it by email.";
    } else if (!found.identifier && !isEmail && !options.send_sms) {
      found.delivery = "This person only has a phone number, so send it by SMS.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    invite.mutate(
      { full_name: name, identifier: contact, role, ...options },
      {
        onSuccess: (user) => onDone(`Invitation sent to ${user.full_name}.`),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: OneErrors = {};
          for (const field of ["full_name", "identifier", "role"] as const) {
            const message = failure.fieldErrors[field]?.[0];
            if (message) fields[field] = message;
          }
          setErrors(fields);
        },
      },
    );
  }

  const fieldErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {invite.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {invite.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" required error={errors.full_name}>
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            )}
          </Field>
          <Field label="Email or phone" required error={errors.identifier}>
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                placeholder="name@school.edu.gh or 024 000 0000"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
              />
            )}
          </Field>
          <RoleSelect
            label="Role"
            roles={roles}
            value={role}
            error={errors.role}
            onChange={setRole}
          />
        </div>
        <FieldSet legend="How to send it" error={errors.delivery}>
          <DeliveryOptions options={options} onChange={onOptions} />
        </FieldSet>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={invite.isPending} loadingText="Sending…">
          <Send aria-hidden="true" /> Send invitation
        </Button>
      </DialogFooter>
    </form>
  );
}

function BulkSummary({ result, rows }: { result: BulkInviteResult; rows: PastedRow[] }) {
  const failed = result.results.filter((item) => !item.ok);
  return (
    <div className="flex flex-col gap-3">
      <Alert tone={failed.length === 0 ? "success" : "warning"} role="status">
        {result.invited === 1 ? "1 invitation sent." : `${result.invited} invitations sent.`}
        {failed.length > 0 && ` ${failed.length} couldn’t be sent:`}
      </Alert>
      {failed.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 ps-5 font-sans text-body-sm text-ink">
          {failed.map((item) => {
            const row = rows[item.row - 1];
            return (
              <li key={item.row}>
                {`${row ? `${row.full_name} (line ${row.line})` : `Row ${item.row}`}: ${item.error || FALLBACK_ERROR}`}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function SeveralPeople({
  roles,
  options,
  onOptions,
}: {
  roles: Role[];
  options: Options;
  onOptions: (options: Options) => void;
}) {
  const invite = useBulkInvite();
  const [list, setList] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<Partial<Record<"list" | "role" | "delivery", string>>>({});
  const parsed = parseList(list);

  if (invite.isSuccess) {
    return (
      <>
        <DialogBody>
          <BulkSummary result={invite.data} rows={parsed.rows} />
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => invite.reset()}>
            Invite more
          </Button>
          <DialogClose asChild>
            <Button>Done</Button>
          </DialogClose>
        </DialogFooter>
      </>
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: typeof errors = {};
    if (parsed.rows.length === 0) found.list = "Paste at least one person: name, email or phone.";
    else if (parsed.problems.length > 0) found.list = "Fix the lines below first.";
    if (!role) found.role = "Choose the role for people without one.";
    if (!options.send_email && !options.send_sms) found.delivery = "Choose email, SMS or both.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    invite.mutate({
      rows: parsed.rows.map(({ full_name, identifier, role: rowRole }) => ({
        full_name,
        identifier,
        role: rowRole,
      })),
      role,
      ...options,
    });
  }

  const ready = parsed.rows.length;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {invite.isError && (
          <Alert tone="danger" role="alert">
            {invite.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Field
          label="People to invite"
          required
          error={errors.list}
          hint="One per line: full name, email or phone, and a role if it differs. Rows copied from a spreadsheet work too."
        >
          {(control) => (
            <Textarea
              {...control}
              rows={6}
              spellCheck={false}
              placeholder={
                "Comfort Addo, c.addo@school.edu.gh, Teacher\nKwame Boateng, 024 551 2093"
              }
              value={list}
              onChange={(event) => setList(event.target.value)}
            />
          )}
        </Field>
        <p aria-live="polite" className="font-sans text-body-sm text-muted">
          {list.trim()
            ? `${ready === 1 ? "1 person" : `${ready} people`} ready${
                parsed.problems.length > 0
                  ? `, ${parsed.problems.length} line${parsed.problems.length === 1 ? "" : "s"} to fix`
                  : ""
              }.`
            : ""}
        </p>
        {parsed.problems.length > 0 && (
          <ul className="flex list-disc flex-col gap-1 ps-5 font-sans text-body-sm text-danger">
            {parsed.problems.slice(0, 8).map((problem) => (
              <li key={`${problem.line}-${problem.message}`}>{problem.message}</li>
            ))}
          </ul>
        )}
        <RoleSelect
          label="Role for people without one"
          roles={roles}
          value={role}
          error={errors.role}
          onChange={setRole}
        />
        <FieldSet legend="How to send them" error={errors.delivery}>
          <DeliveryOptions options={options} onChange={onOptions} />
        </FieldSet>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={invite.isPending} loadingText="Sending…">
          <Send aria-hidden="true" />
          {ready > 1 ? `Send ${ready} invitations` : "Send invitation"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function InviteBody({ roles, onDone }: { roles: Role[]; onDone: (message: string) => void }) {
  const [mode, setMode] = useState<Mode>("one");
  const [options, setOptions] = useState<Options>({
    send_email: true,
    send_sms: true,
    require_two_step: false,
  });
  return (
    <>
      <div className="px-6 pt-5 sm:px-7">
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2 font-sans text-body-sm text-ink">
          <legend className="sr-only">Who to invite</legend>
          {(
            [
              ["one", "One person"],
              ["several", "Several (paste a list)"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="invite-mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="size-5 accent-success"
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      {mode === "one" ? (
        <OnePerson roles={roles} options={options} onOptions={setOptions} onDone={onDone} />
      ) : (
        <SeveralPeople roles={roles} options={options} onOptions={setOptions} />
      )}
    </>
  );
}

/** Invite users (09/11): one person, or several pasted from a list. */
export function InviteDialog({
  open,
  roles,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  roles: Role[];
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" title="Invite users" aria-describedby={undefined}>
        {open && (
          <InviteBody
            roles={roles}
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
