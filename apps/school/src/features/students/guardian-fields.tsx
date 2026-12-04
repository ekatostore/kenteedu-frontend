"use client";

import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Check, Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { useGuardianSearch } from "./api";
import { RELATIONSHIPS, type FormErrors, type GuardianDraft } from "./student-form";

const SEARCH_DELAY_MS = 300;

/** "Link existing guardian": type a name, phone or a child's name, then pick one. */
function FindGuardian({
  idPrefix,
  chosen,
  error,
  onChoose,
}: {
  idPrefix: string;
  chosen: GuardianDraft["existing"];
  error?: string;
  onChoose: (guardian: GuardianDraft["existing"]) => void;
}) {
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(typed.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [typed]);
  const search = useGuardianSearch(q);
  const results = search.data?.results ?? [];

  if (chosen) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-success-soft px-4 py-3 font-sans">
        <span className="flex items-center gap-2 text-body-sm font-bold text-success-ink">
          <Check aria-hidden="true" className="size-4" />
          {chosen.name}
        </span>
        <Button size="sm" variant="ghost" onClick={() => onChoose(null)}>
          <X aria-hidden="true" /> Choose someone else
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Field
        label="Find a guardian"
        required
        error={error}
        hint="Their name, phone number, or one of their children"
        id={`${idPrefix}-find`}
      >
        {(control) => (
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              {...control}
              type="search"
              autoComplete="off"
              className="ps-11"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        )}
      </Field>
      {q.length >= 2 && (
        <div aria-live="polite">
          {search.isFetching && results.length === 0 ? (
            <p className="font-sans text-body-sm text-muted">Searching…</p>
          ) : results.length === 0 ? (
            <p className="font-sans text-body-sm text-muted">
              Nobody found. Add them as a new guardian instead.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
              {results.map((guardian) => (
                <li key={guardian.id}>
                  <button
                    type="button"
                    onClick={() => onChoose({ id: guardian.id, name: guardian.full_name })}
                    className="hover-tint flex w-full flex-col items-start px-4 py-3 text-left font-sans focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-success"
                  >
                    <span className="text-body-sm font-bold text-ink">{guardian.full_name}</span>
                    <span className="text-caption text-muted">
                      {[guardian.phone, guardian.children.map((child) => child.name).join(", ")]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** One parent or guardian on the enrollment form (05/03), or "Link guardian" on a profile. */
export function GuardianFields({
  idPrefix,
  index,
  guardian,
  errors,
  canSearch,
  onChange,
}: {
  idPrefix: string;
  index: number;
  guardian: GuardianDraft;
  errors: FormErrors;
  /** Finding an existing guardian needs guardians.view. */
  canSearch: boolean;
  onChange: (guardian: GuardianDraft) => void;
}) {
  const key = `guardians.${index}`;
  const set = <K extends keyof GuardianDraft>(field: K, value: GuardianDraft[K]) =>
    onChange({ ...guardian, [field]: value });

  const text = (
    field: "full_name" | "phone" | "email" | "occupation" | "address",
    label: string,
    options: { required?: boolean; type?: string; autoComplete?: string } = {},
  ) => (
    <Field label={label} required={options.required} error={errors[`${key}.${field}`]}>
      {(control) => (
        <Input
          {...control}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete ?? "off"}
          value={guardian[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  return (
    <div className="flex flex-col gap-5">
      {canSearch && (
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2 font-sans text-body-sm text-ink">
          <legend className="sr-only">New or existing guardian</legend>
          {(
            [
              ["new", "Add new guardian"],
              ["existing", "Link existing guardian"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name={`${idPrefix}-mode`}
                value={value}
                checked={guardian.mode === value}
                onChange={() => set("mode", value)}
                className="size-5 accent-success"
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}

      {guardian.mode === "existing" ? (
        <FindGuardian
          idPrefix={idPrefix}
          chosen={guardian.existing}
          error={errors[`${key}.existing`]}
          onChoose={(existing) => set("existing", existing)}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {text("full_name", "Full name", { required: true })}
          <RelationshipSelect
            value={guardian.relationship}
            error={errors[`${key}.relationship`]}
            onChange={(value) => set("relationship", value)}
          />
          {text("phone", "Phone number", { required: true, type: "tel", autoComplete: "off" })}
          {text("email", "Email", { type: "email" })}
          {text("occupation", "Occupation")}
          {text("address", "Address")}
        </div>
      )}
      {guardian.mode === "existing" && (
        <div className="md:w-1/2">
          <RelationshipSelect
            value={guardian.relationship}
            error={errors[`${key}.relationship`]}
            onChange={(value) => set("relationship", value)}
          />
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Checkbox
          checked={guardian.is_primary}
          onChange={(event) => set("is_primary", event.target.checked)}
          label="Primary contact for school communication"
        />
        <Checkbox
          checked={guardian.can_pick_up}
          onChange={(event) => set("can_pick_up", event.target.checked)}
          label="Allowed to pick up the student"
        />
        <Checkbox
          checked={guardian.invite_to_portal}
          onChange={(event) => set("invite_to_portal", event.target.checked)}
          label="Create parent portal account and send invite by SMS"
        />
      </div>
    </div>
  );
}

function RelationshipSelect({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label="Relationship" required error={error}>
      {(control) => (
        <NativeSelect {...control} value={value} onChange={(event) => onChange(event.target.value)}>
          {RELATIONSHIPS.map((relationship) => (
            <option key={relationship} value={relationship}>
              {relationship}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}
