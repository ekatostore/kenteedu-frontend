"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { isGhanaPhone } from "@/lib/phone";

import { useSaveBillingDetails, type BillingDetails, type DetailsInput } from "./api";

const FIELDS = [
  "contact_name",
  "contact_role",
  "email",
  "phone",
  "tax_id",
  "momo_network",
  "momo_number",
] as const;

type Values = Record<(typeof FIELDS)[number], string>;
type Errors = Partial<Record<(typeof FIELDS)[number], string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function valuesFrom(details: BillingDetails): Values {
  return {
    contact_name: details.contact_name,
    contact_role: details.contact_role,
    email: details.email,
    phone: details.phone_display || details.phone,
    tax_id: details.tax_id,
    momo_network: details.momo_network,
    momo_number: details.momo_number_display || details.momo_number,
  };
}

function DetailsForm({
  details,
  networks,
  onDone,
}: {
  details: BillingDetails;
  networks: { code: string; label: string }[];
  onDone: () => void;
}) {
  const save = useSaveBillingDetails();
  const [base] = useState(() => valuesFrom(details));
  const [values, setValues] = useState(base);
  const [errors, setErrors] = useState<Errors>({});

  const set = (field: keyof Values, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (values.email.trim() && !EMAIL.test(values.email.trim())) {
      found.email = "Enter an email address like accounts@school.edu.gh.";
    }
    if (values.phone.trim() && !isGhanaPhone(values.phone)) {
      found.phone = "Enter a Ghana number, like 024 551 2093.";
    }
    if (values.momo_number.trim() && !isGhanaPhone(values.momo_number)) {
      found.momo_number = "Enter a Ghana number, like 024 551 2093.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const changes: DetailsInput = {};
    for (const field of FIELDS) {
      const value = values[field].trim();
      if (value !== base[field].trim()) changes[field] = value;
    }
    if (Object.keys(changes).length === 0) {
      onDone();
      return;
    }
    save.mutate(changes, {
      onSuccess: onDone,
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        const fields: Errors = {};
        for (const field of FIELDS) {
          const message = failure.fieldErrors[field]?.[0];
          if (message) fields[field] = message;
        }
        setErrors(fields);
      },
    });
  }

  const text = (
    field: keyof Values,
    label: string,
    options: { type?: string; autoComplete?: string; hint?: string } = {},
  ) => (
    <Field label={label} error={errors[field]} hint={options.hint}>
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

  const fieldErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {save.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          {text("contact_name", "Billing contact", { autoComplete: "name" })}
          {text("contact_role", "Their role", { hint: "For example Accountant" })}
          {text("email", "Email for invoices", { type: "email", autoComplete: "email" })}
          {text("phone", "Phone for reminders", { type: "tel", autoComplete: "tel-national" })}
          {text("tax_id", "Tax ID (TIN)")}
        </div>
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-3 font-sans text-label text-ink-soft">
            Mobile Money for renewals
          </legend>
          <Field label="Network" error={errors.momo_network}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.momo_network}
                onChange={(event) => set("momo_network", event.target.value)}
              >
                <option value="">Choose…</option>
                {networks.map((network) => (
                  <option key={network.code} value={network.code}>
                    {network.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("momo_number", "Mobile Money number", { type: "tel" })}
        </fieldset>
        <p className="font-sans text-body-sm text-muted">
          Empty fields use the school’s own contacts from Settings → General.
        </p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          Save details
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Edit billing details (09/07): who gets invoices and reminders, and how renewals are paid. */
export function BillingDetailsDialog({
  open,
  details,
  networks,
  onOpenChange,
}: {
  open: boolean;
  details: BillingDetails;
  networks: { code: string; label: string }[];
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" title="Billing details">
        {open && (
          <DetailsForm details={details} networks={networks} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
