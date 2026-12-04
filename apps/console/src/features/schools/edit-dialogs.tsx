"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/forms";
import { isGhanaPhone } from "@/lib/phone";

import { useUpdateSchool, type SchoolDetail, type SchoolOptions } from "./api";
import { REGIONS } from "./statuses";

function ModulesForm({
  school,
  modules,
  onDone,
}: {
  school: SchoolDetail;
  modules: SchoolOptions["optional_modules"];
  onDone: () => void;
}) {
  const update = useUpdateSchool(school.id);
  const [chosen, setChosen] = useState(() => new Set(school.allowed_modules));

  function toggle(id: string, on: boolean) {
    setChosen((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        update.mutate(
          { allowed_modules: modules.map((m) => m.id).filter((id) => chosen.has(id)) },
          { onSuccess: onDone },
        );
      }}
    >
      <DialogBody>
        {update.isError && (
          <Alert tone="danger" role="alert">
            {update.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <fieldset className="min-w-0">
          <legend className="sr-only">Optional modules this school may turn on</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {modules.map((module) => (
              <Checkbox
                key={module.id}
                label={module.label}
                checked={chosen.has(module.id)}
                onChange={(event) => toggle(module.id, event.target.checked)}
              />
            ))}
          </div>
        </fieldset>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="brand" loading={update.isPending} loadingText="Saving…">
          Save modules
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditModulesDialog({
  school,
  modules,
  open,
  onOpenChange,
}: {
  school: SchoolDetail;
  modules: SchoolOptions["optional_modules"];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Modules allowed"
        description="Optional modules this school may turn on. Turning one off here hides it, but keeps its data and permissions."
      >
        <ModulesForm school={school} modules={modules} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type DetailField = "name" | "school_type" | "region" | "city" | "official_email" | "phone";

function DetailsForm({
  school,
  schoolTypes,
  onDone,
}: {
  school: SchoolDetail;
  schoolTypes: SchoolOptions["school_types"];
  onDone: () => void;
}) {
  const update = useUpdateSchool(school.id);
  const [values, setValues] = useState<Record<DetailField, string>>({
    name: school.name,
    school_type: school.school_type,
    region: school.region,
    city: school.city,
    official_email: school.official_email,
    phone: school.phone_display || school.phone,
  });
  const [problems, setProblems] = useState<Partial<Record<DetailField, string>>>({});
  const [topError, setTopError] = useState<string | null>(null);
  const set = (field: DetailField) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: Partial<Record<DetailField, string>> = {};
    if (values.name.trim().length < 2) found.name = "Enter the school’s name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.official_email.trim())) {
      found.official_email = "Enter a valid email address.";
    }
    if (!isGhanaPhone(values.phone)) found.phone = "Enter a Ghana phone number, like 030 330 1188.";
    setProblems(found);
    setTopError(null);
    if (Object.keys(found).length > 0) return;
    update.mutate(
      {
        name: values.name.trim(),
        school_type: values.school_type,
        region: values.region,
        city: values.city.trim(),
        official_email: values.official_email.trim(),
        phone: values.phone.trim(),
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          if (!(error instanceof ApiError)) {
            setTopError(FALLBACK_ERROR);
            return;
          }
          const fields: Partial<Record<DetailField, string>> = {};
          for (const key of Object.keys(values) as DetailField[]) {
            const text = error.fieldErrors[key]?.[0];
            if (text) fields[key] = text;
          }
          setProblems(fields);
          if (Object.keys(fields).length === 0) setTopError(error.message || FALLBACK_ERROR);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {topError && (
          <Alert tone="danger" role="alert">
            {topError}
          </Alert>
        )}
        <Field label="School name" required error={problems.name}>
          {(control) => (
            <Input
              {...control}
              value={values.name}
              onChange={(event) => set("name")(event.target.value)}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="School type" error={problems.school_type}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.school_type}
                onChange={(event) => set("school_type")(event.target.value)}
              >
                <option value="">Not given</option>
                {schoolTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Region" error={problems.region}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.region}
                onChange={(event) => set("region")(event.target.value)}
              >
                <option value="">Not given</option>
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="City / town" error={problems.city}>
            {(control) => (
              <Input
                {...control}
                value={values.city}
                onChange={(event) => set("city")(event.target.value)}
              />
            )}
          </Field>
          <Field label="Phone" required error={problems.phone}>
            {(control) => (
              <Input
                {...control}
                type="tel"
                autoComplete="off"
                value={values.phone}
                onChange={(event) => set("phone")(event.target.value)}
              />
            )}
          </Field>
        </div>
        <Field label="Official email" required error={problems.official_email}>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="off"
              value={values.official_email}
              onChange={(event) => set("official_email")(event.target.value)}
            />
          )}
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="brand" loading={update.isPending} loadingText="Saving…">
          Save details
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditDetailsDialog({
  school,
  schoolTypes,
  open,
  onOpenChange,
}: {
  school: SchoolDetail;
  schoolTypes: SchoolOptions["school_types"];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="School details"
        description="How the platform records this school and reaches it."
      >
        <DetailsForm school={school} schoolTypes={schoolTypes} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
