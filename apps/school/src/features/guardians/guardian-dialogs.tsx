"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Textarea } from "@repo/ui/textarea";
import { useState, type FormEvent } from "react";

import { RELATIONSHIPS } from "@/features/students/student-form";
import { FALLBACK_ERROR } from "@/lib/api";

import { useLinkToStudent, useUpdateGuardian, type Guardian } from "./api";
import {
  guardianChanges,
  linkOptionsInput,
  validateGuardian,
  type FormErrors,
  type GuardianValues,
  type LinkOptions,
} from "./guardian-form";
import { StudentPicker, type PickedStudent } from "./student-picker";

const FIELDS = ["full_name", "phone", "email", "occupation", "address"] as const;

function fieldErrorsFrom(failure: unknown): FormErrors {
  if (!(failure instanceof ApiError)) return {};
  const fields: FormErrors = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    const name = key.replace(/^new\./, "");
    if (messages[0]) fields[name] = messages[0];
  }
  return fields;
}

export function GuardianDetailsFields({
  idPrefix,
  values,
  errors,
  onChange,
}: {
  idPrefix: string;
  values: GuardianValues;
  errors: FormErrors;
  onChange: (values: GuardianValues) => void;
}) {
  const set = (field: keyof GuardianValues, value: string) =>
    onChange({ ...values, [field]: value });
  const input = (
    field: Exclude<keyof GuardianValues, "address">,
    label: string,
    options: { required?: boolean; type?: string; autoComplete?: string; hint?: string } = {},
  ) => (
    <Field
      id={`${idPrefix}-${field}`}
      label={label}
      required={options.required}
      optional={!options.required}
      error={errors[field]}
      hint={options.hint}
    >
      {(control) => (
        <Input
          {...control}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete ?? "off"}
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {input("full_name", "Full name", { required: true })}
      {input("phone", "Phone", {
        required: true,
        type: "tel",
        hint: "SMS and the portal invitation go here.",
      })}
      {input("email", "Email", { type: "email" })}
      {input("occupation", "Occupation")}
      <Field
        id={`${idPrefix}-address`}
        label="Address"
        optional
        error={errors.address}
        className="md:col-span-2"
      >
        {(control) => (
          <Textarea
            {...control}
            rows={2}
            value={values.address}
            onChange={(event) => set("address", event.target.value)}
          />
        )}
      </Field>
    </div>
  );
}

export function LinkOptionsFields({
  idPrefix,
  options,
  onChange,
}: {
  idPrefix: string;
  options: LinkOptions;
  onChange: (options: LinkOptions) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Field id={`${idPrefix}-relationship`} label="Relationship">
        {(control) => (
          <NativeSelect
            {...control}
            value={options.relationship}
            onChange={(event) => onChange({ ...options, relationship: event.target.value })}
          >
            {RELATIONSHIPS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <div className="flex flex-col gap-3">
        <Checkbox
          checked={options.is_primary}
          onChange={(event) => onChange({ ...options, is_primary: event.target.checked })}
          label="Primary contact for school communication"
          description="Replaces the current primary contact. A student’s first guardian is always primary."
        />
        <Checkbox
          checked={options.can_pick_up}
          onChange={(event) => onChange({ ...options, can_pick_up: event.target.checked })}
          label="Allowed to pick up from school"
        />
        <Checkbox
          checked={options.receives_invoices}
          onChange={(event) => onChange({ ...options, receives_invoices: event.target.checked })}
          label="Receives fee invoices"
        />
      </div>
    </div>
  );
}

export const valuesOf = (guardian: Guardian): GuardianValues => ({
  full_name: guardian.full_name,
  phone: guardian.phone,
  email: guardian.email,
  occupation: guardian.occupation,
  address: guardian.address,
});

function EditForm({ guardian, onDone }: { guardian: Guardian; onDone: (message: string) => void }) {
  const update = useUpdateGuardian();
  const [base] = useState(() => valuesOf(guardian));
  const [values, setValues] = useState(base);
  const [errors, setErrors] = useState<FormErrors>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateGuardian(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const changes = guardianChanges(values, base);
    if (Object.keys(changes).length === 0) {
      onDone("Nothing changed.");
      return;
    }
    update.mutate(
      { id: guardian.id, ...changes },
      {
        onSuccess: (saved) => onDone(`${saved.full_name}’s details are saved.`),
        onError: (failure) => setErrors(fieldErrorsFrom(failure)),
      },
    );
  }

  const fieldErrors = FIELDS.some((field) => errors[field]);

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {update.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {update.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <GuardianDetailsFields
          idPrefix="edit-guardian"
          values={values}
          errors={errors}
          onChange={setValues}
        />
        {guardian.portal.status === "active" && (
          <p className="font-sans text-caption text-muted">
            They sign in to the portal with their phone or email, so changes here change how they
            sign in.
          </p>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={update.isPending} loadingText="Saving…">
          Save changes
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditGuardianDialog({
  guardian,
  onOpenChange,
  onDone,
}: {
  guardian: Guardian | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={guardian !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={guardian ? `Edit ${guardian.full_name}` : "Edit guardian"}
        description="Their details are shared by every child they’re linked to."
      >
        {guardian && (
          <EditForm
            key={guardian.id}
            guardian={guardian}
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

function LinkForm({ guardian, onDone }: { guardian: Guardian; onDone: (message: string) => void }) {
  const link = useLinkToStudent();
  const [student, setStudent] = useState<PickedStudent[]>([]);
  const [options, setOptions] = useState<LinkOptions>({
    relationship: guardian.children[0]?.relationship || "Guardian",
    is_primary: false,
    can_pick_up: true,
    receives_invoices: true,
  });
  const [error, setError] = useState<string | undefined>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const chosen = student[0];
    if (!chosen) {
      setError("Choose a student.");
      return;
    }
    setError(undefined);
    link.mutate(
      { student: chosen.id, guardian: guardian.id, ...linkOptionsInput(options) },
      { onSuccess: () => onDone(`${guardian.full_name} is linked to ${chosen.name}.`) },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {link.isError && (
          <Alert tone="danger" role="alert">
            {link.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <StudentPicker
          idPrefix="link-student"
          label="Student"
          picked={student}
          exclude={guardian.children.map((child) => child.id)}
          single
          error={error}
          onChange={(picked) => {
            setStudent(picked);
            if (picked.length > 0) setError(undefined);
          }}
        />
        <LinkOptionsFields idPrefix="link-student" options={options} onChange={setOptions} />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={link.isPending} loadingText="Linking…">
          Link student
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LinkStudentDialog({
  guardian,
  onOpenChange,
  onDone,
}: {
  guardian: Guardian | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={guardian !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={guardian ? `Link ${guardian.full_name} to a student` : "Link to a student"}
        description="For a sibling who joined, or another child they’re responsible for."
      >
        {guardian && (
          <LinkForm
            key={guardian.id}
            guardian={guardian}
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
