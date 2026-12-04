"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";

import { useLinkGuardian, useUnlink, useUpdateLink, type GuardianLink } from "./api";
import { GuardianFields } from "./guardian-fields";
import {
  emptyGuardian,
  errorsFromApi,
  guardianInput,
  RELATIONSHIPS,
  validateGuardians,
  type FormErrors,
  type GuardianDraft,
} from "./student-form";

function LinkForm({
  studentId,
  first,
  onDone,
}: {
  studentId: string;
  first: boolean;
  onDone: (message: string) => void;
}) {
  const { can } = useSession();
  const link = useLinkGuardian(studentId);
  const [guardian, setGuardian] = useState<GuardianDraft>(() => ({
    ...emptyGuardian(first),
    relationship: "Guardian",
    invite_to_portal: false,
  }));
  const [errors, setErrors] = useState<FormErrors>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateGuardians([guardian], false);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    link.mutate(guardianInput(guardian), {
      onSuccess: (created) => onDone(`${created.guardian.full_name} is linked.`),
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        // The API names this form's fields without the "guardians.0." prefix.
        const fields = errorsFromApi(
          Object.fromEntries(
            Object.entries(failure.fieldErrors).map(([key, value]) => [
              `guardians.0.${key}`,
              value,
            ]),
          ),
        );
        setErrors(fields);
      },
    });
  }

  const fieldErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {link.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {link.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <GuardianFields
          idPrefix="link"
          index={0}
          guardian={guardian}
          errors={errors}
          canSearch={can("guardians")}
          onChange={setGuardian}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={link.isPending} loadingText="Linking…">
          Link guardian
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LinkGuardianDialog({
  open,
  studentId,
  studentName,
  first,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  studentId: string;
  studentName: string;
  first: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={`Link a guardian to ${studentName}`}
        description="One guardian per phone number: siblings share theirs."
      >
        {open && (
          <LinkForm
            studentId={studentId}
            first={first}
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

function EditLinkForm({
  studentId,
  link,
  onDone,
}: {
  studentId: string;
  link: GuardianLink;
  onDone: (message: string) => void;
}) {
  const update = useUpdateLink(studentId);
  const [relationship, setRelationship] = useState(link.relationship || "Guardian");
  const [primary, setPrimary] = useState(link.is_primary);
  const [pickUp, setPickUp] = useState(link.can_pick_up);
  const [invoices, setInvoices] = useState(link.receives_invoices);
  const options: string[] = RELATIONSHIPS.includes(relationship as (typeof RELATIONSHIPS)[number])
    ? [...RELATIONSHIPS]
    : [relationship, ...RELATIONSHIPS];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        update.mutate(
          {
            id: link.id,
            relationship,
            is_primary: primary,
            can_pick_up: pickUp,
            receives_invoices: invoices,
          },
          { onSuccess: () => onDone(`${link.guardian.full_name}’s details are saved.`) },
        );
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <DialogBody>
        {update.isError && (
          <Alert tone="danger" role="alert">
            {update.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Field label="Relationship">
          {(control) => (
            <NativeSelect
              {...control}
              value={relationship}
              onChange={(event) => setRelationship(event.target.value)}
            >
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="flex flex-col gap-3">
          <Checkbox
            checked={primary}
            disabled={link.is_primary}
            onChange={(event) => setPrimary(event.target.checked)}
            label="Primary contact for school communication"
            description={
              link.is_primary ? "Make another guardian primary to change this." : undefined
            }
          />
          <Checkbox
            checked={pickUp}
            onChange={(event) => setPickUp(event.target.checked)}
            label="Allowed to pick up the student"
          />
          <Checkbox
            checked={invoices}
            onChange={(event) => setInvoices(event.target.checked)}
            label="Receives fee invoices and reminders"
          />
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={update.isPending} loadingText="Saving…">
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditLinkDialog({
  studentId,
  link,
  onOpenChange,
  onDone,
}: {
  studentId: string;
  link: GuardianLink | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={link !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={link ? link.guardian.full_name : "Guardian"}
        aria-describedby={undefined}
      >
        {link && (
          <EditLinkForm
            key={link.id}
            studentId={studentId}
            link={link}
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

function UnlinkForm({
  studentId,
  link,
  onDone,
}: {
  studentId: string;
  link: GuardianLink;
  onDone: (message: string) => void;
}) {
  const unlink = useUnlink(studentId);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        unlink.mutate(link.id, {
          onSuccess: () => onDone(`${link.guardian.full_name} is unlinked.`),
        });
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      {unlink.isError && (
        <DialogBody>
          <Alert tone="danger" role="alert">
            {unlink.error.message || FALLBACK_ERROR}
          </Alert>
        </DialogBody>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Keep</Button>
        </DialogClose>
        <Button type="submit" variant="danger" loading={unlink.isPending} loadingText="Unlinking…">
          Unlink
        </Button>
      </DialogFooter>
    </form>
  );
}

export function UnlinkDialog({
  studentId,
  studentName,
  link,
  onOpenChange,
  onDone,
}: {
  studentId: string;
  studentName: string;
  link: GuardianLink | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={link !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={link ? `Unlink ${link.guardian.full_name}?` : "Unlink guardian?"}
        description={`They stay on record and keep any other children, but are no longer ${studentName}’s guardian.`}
      >
        {link && (
          <UnlinkForm
            key={link.id}
            studentId={studentId}
            link={link}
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
