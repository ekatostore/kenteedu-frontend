"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Textarea } from "@repo/ui/textarea";
import { Check, Download } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { Section } from "@/features/profile/security-cards";
import type { SchoolProfile } from "@/features/setup/api";
import { LogoPicker } from "@/features/setup/logo-picker";
import { OWNERSHIP, REGIONS, SCHOOL_TYPES } from "@/features/setup/profile-form";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";

import { useGeneral, useSaveGeneral } from "./api";
import {
  DATE_FORMATS,
  GENERAL_FIELDS,
  generalChanges,
  generalValues,
  TIME_ZONES,
  validateGeneral,
  type GeneralErrors,
  type GeneralValues,
} from "./general-form";
import { SettingsFrame, TabError, TabLoading } from "./settings-shell";

type Choice = { value: string; label: string };

function ColourField({
  label,
  value,
  error,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const valid = /^#[0-9A-Fa-f]{6}$/.test(value.trim());
  return (
    <Field label={label} error={error} hint="A hex colour, like #123B2A">
      {(control) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="size-12 shrink-0 rounded-lg border border-field"
            style={{ backgroundColor: valid ? value.trim() : "transparent" }}
          />
          <Input
            {...control}
            disabled={disabled}
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      )}
    </Field>
  );
}

function ExportCard() {
  const { can } = useSession();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const exports = [
    { key: "students", label: "Export all students (CSV)", path: "v1/students/export/" },
    { key: "staff", label: "Export staff (CSV)", path: "v1/staff/export/" },
  ].filter((item) => can(item.key, "export"));

  async function run(item: (typeof exports)[number]) {
    setBusy(item.key);
    setProblem(null);
    try {
      await downloadFile(item.path, undefined, `${item.key}.csv`);
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  if (exports.length === 0) return null;
  return (
    <Section
      id="export-heading"
      title="Data & export"
      description="Download your data at any time."
    >
      <div className="flex flex-wrap gap-3">
        {exports.map((item) => (
          <Button
            key={item.key}
            variant="outline"
            loading={busy === item.key}
            loadingText="Preparing…"
            disabled={busy !== null && busy !== item.key}
            onClick={() => void run(item)}
          >
            <Download aria-hidden="true" /> {item.label}
          </Button>
        ))}
      </div>
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
    </Section>
  );
}

function GeneralForm({ profile }: { profile: SchoolProfile }) {
  const { can } = useSession();
  const editable = can("settings", "edit");
  const save = useSaveGeneral();
  const [base, setBase] = useState(() => generalValues(profile));
  const [source, setSource] = useState(profile);
  const [values, setValues] = useState(base);
  const [errors, setErrors] = useState<GeneralErrors>({});
  const [saved, setSaved] = useState(false);
  const [thisYear] = useState(() => new Date().getFullYear());

  const changes = generalChanges(values, base);
  const dirty = Object.keys(changes).length > 0;

  // Saved here or elsewhere (the setup wizard, another tab) while nothing is being edited.
  if (profile !== source) {
    setSource(profile);
    if (!dirty) {
      const fresh = generalValues(profile);
      setBase(fresh);
      setValues(fresh);
    }
  }

  const set = (field: keyof GeneralValues, value: string) => {
    setSaved(false);
    setValues((current) => ({ ...current, [field]: value }));
  };

  function discard() {
    setValues(base);
    setErrors({});
  }

  function submit() {
    const found = validateGeneral(values, thisYear);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(changes, {
      onSuccess: (next) => {
        const fresh = generalValues(next);
        setSource(next);
        setBase(fresh);
        setValues(fresh);
        setSaved(true);
      },
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        const fields: GeneralErrors = {};
        for (const field of GENERAL_FIELDS) {
          const message = failure.fieldErrors[field]?.[0];
          if (message) fields[field] = message;
        }
        setErrors(fields);
      },
    });
  }

  const fieldErrors = Object.keys(errors).length > 0;

  const text = (
    field: keyof GeneralValues,
    label: string,
    options: {
      required?: boolean;
      hint?: string;
      type?: string;
      autoComplete?: string;
      placeholder?: string;
      className?: string;
    } = {},
  ) => (
    <Field
      label={label}
      required={options.required}
      error={errors[field]}
      hint={options.hint}
      className={options.className}
    >
      {(control) => (
        <Input
          {...control}
          disabled={!editable}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete ?? "off"}
          placeholder={options.placeholder}
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  const select = (
    field: keyof GeneralValues,
    label: string,
    choices: readonly Choice[],
    empty?: string,
  ) => (
    <Field label={label} error={errors[field]}>
      {(control) => (
        <NativeSelect
          {...control}
          disabled={!editable}
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        >
          {empty !== undefined && <option value="">{empty}</option>}
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );

  return (
    <div className="flex flex-col gap-6">
      {!editable && (
        <Alert tone="info">Your role can look at these settings but not change them.</Alert>
      )}

      <Section
        id="profile-heading"
        title="School profile"
        description="Shown on report cards, receipts and the parent portal."
      >
        <div className="grid gap-5 md:grid-cols-2">
          {text("name", "School name", { required: true, autoComplete: "organization" })}
          {text("short_name", "Short name", { hint: "Used on receipts and IDs" })}
          {select("school_type", "School type", SCHOOL_TYPES, "Choose…")}
          {select("ownership", "Ownership", OWNERSHIP, "Choose…")}
          {text("motto", "Motto")}
          {text("year_founded", "Year founded", { placeholder: "e.g. 1998" })}
          {text("email", "Email", { required: true, type: "email", autoComplete: "email" })}
          {text("phone", "Phone", { required: true, type: "tel", autoComplete: "tel-national" })}
          {text("website", "Website", { type: "url", placeholder: "https://" })}
          {select(
            "region",
            "Region",
            REGIONS.map((region) => ({ value: region, label: region })),
            "Choose…",
          )}
          {text("city", "City / town")}
          {text("digital_address", "Digital address", { placeholder: "GA-492-7781" })}
          <Field label="Street address" error={errors.street_address} className="md:col-span-2">
            {(control) => (
              <Textarea
                {...control}
                disabled={!editable}
                rows={2}
                autoComplete="street-address"
                value={values.street_address}
                onChange={(event) => set("street_address", event.target.value)}
              />
            )}
          </Field>
        </div>
      </Section>

      <Section
        id="branding-heading"
        title="Branding"
        description="Your logo and colours on documents and the portal."
      >
        <LogoPicker disabled={!editable} />
        <div className="grid gap-5 md:grid-cols-2">
          <ColourField
            label="Primary colour"
            value={values.primary_colour}
            error={errors.primary_colour}
            disabled={!editable}
            onChange={(value) => set("primary_colour", value)}
          />
          <ColourField
            label="Accent colour"
            value={values.accent_colour}
            error={errors.accent_colour}
            disabled={!editable}
            onChange={(value) => set("accent_colour", value)}
          />
          {text("report_footer", "Report card footer", {
            hint: "A line at the bottom of every report card",
          })}
        </div>
      </Section>

      <Section
        id="localisation-heading"
        title="Localisation"
        description="Formats used across the system."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Currency" hint="Every amount is in cedis">
            {(control) => (
              <NativeSelect {...control} disabled value="GHS">
                <option value="GHS">Ghana cedi (GH₵)</option>
              </NativeSelect>
            )}
          </Field>
          {select("time_zone", "Time zone", TIME_ZONES)}
          {select("date_format", "Date format", DATE_FORMATS)}
          {text("sms_sender_name", "SMS sender name", {
            hint: "3–11 letters or numbers. The SMS provider must approve a new name first.",
          })}
        </div>
      </Section>

      <ExportCard />

      {editable && (
        <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
          <p role="status" className="mr-auto font-sans text-body-sm text-muted">
            {save.isError
              ? ""
              : saved && !dirty
                ? "Settings saved."
                : dirty
                  ? "You have unsaved changes."
                  : ""}
          </p>
          {fieldErrors && (
            <p role="alert" className="mr-auto font-sans text-body-sm font-semibold text-danger">
              Check the highlighted fields.
            </p>
          )}
          {save.isError && !fieldErrors && (
            <Alert tone="danger" role="alert" className="mr-auto">
              {save.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          <Button variant="ghost" className="text-success" disabled={!dirty} onClick={discard}>
            Discard
          </Button>
          <Button loading={save.isPending} loadingText="Saving…" disabled={!dirty} onClick={submit}>
            <Check aria-hidden="true" /> Save changes
          </Button>
        </div>
      )}
    </div>
  );
}

function GeneralTab() {
  const general = useGeneral();
  if (general.isPending) return <TabLoading />;
  if (general.isError) {
    return <TabError message={general.error.message} onRetry={() => void general.refetch()} />;
  }
  return <GeneralForm profile={general.data} />;
}

/** Settings → General (09/02): the school profile, branding, localisation and exports. */
export function GeneralPage() {
  return (
    <SettingsFrame tab="general">
      <GeneralTab />
    </SettingsFrame>
  );
}
