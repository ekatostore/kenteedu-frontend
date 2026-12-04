"use client";

import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Switch } from "@repo/ui/switch";
import { Textarea } from "@repo/ui/textarea";

import type { DisciplineOptions } from "./api";
import type { IncidentErrors, IncidentValues } from "./discipline";

/** The fields of a discipline record (the students are picked separately when recording). */
export function IncidentFields({
  options,
  values,
  errors,
  today,
  onChange,
}: {
  options: DisciplineOptions;
  values: IncidentValues;
  errors: IncidentErrors;
  today: string;
  onChange: (next: Partial<IncidentValues>) => void;
}) {
  const actions = options.actions.filter(
    (action) => action.allowed || action.key === values.action,
  );
  const chosen = options.actions.find((action) => action.key === values.action);
  const serious = chosen?.always_shared ?? false;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="incident-type" label="What happened" required error={errors.incident_type}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.incident_type}
              onChange={(event) => onChange({ incident_type: event.target.value })}
            >
              <option value="">Choose a type</option>
              {options.types
                .filter((kind) => kind.active || kind.id === values.incident_type)
                .map((kind) => (
                  <option key={kind.id} value={kind.id}>
                    {kind.severity === "serious" ? `${kind.name} (serious)` : kind.name}
                  </option>
                ))}
            </NativeSelect>
          )}
        </Field>
        <Field
          id="incident-location"
          label="Where"
          optional
          hint="e.g. Classroom, field, dormitory"
        >
          {(control) => (
            <Input
              {...control}
              maxLength={120}
              value={values.location}
              onChange={(event) => onChange({ location: event.target.value })}
            />
          )}
        </Field>
        <Field id="incident-day" label="Day" required error={errors.occurred_on}>
          {(control) => (
            <Input
              {...control}
              type="date"
              max={today}
              value={values.occurred_on}
              onChange={(event) => onChange({ occurred_on: event.target.value })}
            />
          )}
        </Field>
        <Field id="incident-time" label="Time" optional>
          {(control) => (
            <Input
              {...control}
              type="time"
              value={values.occurred_at}
              onChange={(event) => onChange({ occurred_at: event.target.value })}
            />
          )}
        </Field>
      </div>
      <Field
        id="incident-description"
        label="What happened, in a few words"
        required
        error={errors.description}
      >
        {(control) => (
          <Textarea
            {...control}
            rows={4}
            maxLength={4000}
            value={values.description}
            onChange={(event) => onChange({ description: event.target.value })}
          />
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="incident-action"
          label="Action taken"
          hint={
            options.manages
              ? undefined
              : "Parents called in, suspension and exclusion are set by the discipline office."
          }
        >
          {(control) => (
            <NativeSelect
              {...control}
              value={values.action}
              onChange={(event) => onChange({ action: event.target.value })}
            >
              {actions.map((action) => (
                <option key={action.key} value={action.key} disabled={!action.allowed}>
                  {action.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id="incident-action-notes" label="Action details" optional>
          {(control) => (
            <Input
              {...control}
              maxLength={2000}
              value={values.action_notes}
              onChange={(event) => onChange({ action_notes: event.target.value })}
            />
          )}
        </Field>
      </div>
      {values.action === "suspension" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="suspended-from" label="Suspended from" required error={errors.suspended_from}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.suspended_from}
                onChange={(event) => onChange({ suspended_from: event.target.value })}
              />
            )}
          </Field>
          <Field id="suspended-until" label="Until" required error={errors.suspended_until}>
            {(control) => (
              <Input
                {...control}
                type="date"
                min={values.suspended_from || undefined}
                value={values.suspended_until}
                onChange={(event) => onChange({ suspended_until: event.target.value })}
              />
            )}
          </Field>
        </div>
      )}
      {options.manages && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
          <div className="font-sans">
            <p className="text-body font-bold text-ink">Share with parents</p>
            <p className="text-body-sm text-ink-soft">
              {serious
                ? "Always shared: the family is told, by SMS if they don’t use the app."
                : "Parents with the app see it and are told."}
            </p>
          </div>
          <Switch
            label="Share with parents"
            checked={serious || values.shared_with_parents}
            disabled={serious}
            onCheckedChange={(checked) => onChange({ shared_with_parents: checked })}
          />
        </div>
      )}
    </div>
  );
}
