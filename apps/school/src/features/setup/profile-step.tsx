"use client";

import { ApiError } from "@repo/api";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Textarea } from "@repo/ui/textarea";
import { useState } from "react";

import { useProfileStep, useSaveProfile, type SchoolProfile } from "./api";
import { LogoPicker } from "./logo-picker";
import {
  OWNERSHIP,
  PROFILE_FIELDS,
  profileInput,
  REGIONS,
  SCHOOL_TYPES,
  validateProfile,
  type ProfileErrors,
  type ProfileValues,
} from "./profile-form";
import { StepCard, StepError, StepFrame, StepLoading } from "./setup-shell";
import { SaveProblem, StepActions, useStepSave } from "./step-actions";

function valuesFrom(profile: SchoolProfile): ProfileValues {
  return {
    name: profile.name,
    short_name: profile.short_name,
    school_type: profile.school_type,
    ownership: profile.ownership,
    motto: profile.motto,
    year_founded: profile.year_founded === null ? "" : String(profile.year_founded),
    email: profile.email,
    phone: profile.phone_display || profile.phone,
    website: profile.website,
    region: profile.region,
    city: profile.city,
    digital_address: profile.digital_address,
    street_address: profile.street_address,
  };
}

/** The school's crest: upload a square PNG or an SVG, or remove it (03/03's Logo card). */
export function LogoCard() {
  return (
    <StepCard id="logo-heading" title="Logo">
      <LogoPicker />
    </StepCard>
  );
}

function ProfileForm({ profile }: { profile: SchoolProfile }) {
  const save = useSaveProfile();
  const [values, setValues] = useState(() => valuesFrom(profile));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [thisYear] = useState(() => new Date().getFullYear());

  const set = (field: keyof ProfileValues, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const step = useStepSave("profile", async (kind) => {
    const found = validateProfile(values, { draft: kind === "draft", thisYear });
    setErrors(found);
    if (Object.keys(found).length > 0) return false;
    try {
      await save.mutateAsync({ ...profileInput(values), draft: kind === "draft" });
      return true;
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fields: ProfileErrors = {};
        for (const field of PROFILE_FIELDS) {
          const message = failure.fieldErrors[field]?.[0];
          if (message) fields[field] = message;
        }
        if (Object.keys(fields).length > 0) {
          setErrors(fields);
          return false;
        }
      }
      throw failure;
    }
  });

  const text = (
    field: keyof ProfileValues,
    label: string,
    options: {
      required?: boolean;
      hint?: string;
      type?: string;
      autoComplete?: string;
      placeholder?: string;
    } = {},
  ) => (
    <Field label={label} required={options.required} error={errors[field]} hint={options.hint}>
      {(control) => (
        <Input
          {...control}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete ?? "off"}
          placeholder={options.placeholder}
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  return (
    <StepFrame
      step="profile"
      title="Tell us about your school"
      lead="This information appears on report cards, receipts and the parent portal."
      footer={<StepActions step="profile" save={step} />}
    >
      <SaveProblem problem={step.problem} />
      <StepCard id="basic-heading" title="Basic information">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {text("name", "School name", { required: true, autoComplete: "organization" })}
          {text("short_name", "Short name / code", { hint: "Used on receipts and IDs" })}
          <Field label="School type" error={errors.school_type}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.school_type}
                onChange={(event) => set("school_type", event.target.value)}
              >
                <option value="">Choose…</option>
                {SCHOOL_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Ownership" error={errors.ownership}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.ownership}
                onChange={(event) => set("ownership", event.target.value)}
              >
                <option value="">Choose…</option>
                {OWNERSHIP.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("motto", "Motto")}
          {text("year_founded", "Year founded", { placeholder: "e.g. 1998" })}
        </div>
      </StepCard>

      <StepCard id="contact-heading" title="Contact & location">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {text("email", "Official email", {
            required: true,
            type: "email",
            autoComplete: "email",
          })}
          {text("phone", "Phone number", {
            required: true,
            type: "tel",
            autoComplete: "tel-national",
          })}
          {text("website", "Website", { type: "url", placeholder: "https://" })}
          <Field label="Region" error={errors.region}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.region}
                onChange={(event) => set("region", event.target.value)}
              >
                <option value="">Choose…</option>
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("city", "City / town")}
          {text("digital_address", "Digital address (GhanaPost GPS)", {
            placeholder: "GA-492-7781",
          })}
          <Field
            label="Street address"
            error={errors.street_address}
            className="md:col-span-2 xl:col-span-3"
          >
            {(control) => (
              <Textarea
                {...control}
                rows={2}
                autoComplete="street-address"
                value={values.street_address}
                onChange={(event) => set("street_address", event.target.value)}
              />
            )}
          </Field>
        </div>
      </StepCard>

      <LogoCard />
    </StepFrame>
  );
}

/** Step 1 (03/03): the school's details, contacts and logo. */
export function ProfileStep() {
  const profile = useProfileStep();
  if (profile.isPending) return <StepLoading step="profile" title="Tell us about your school" />;
  if (profile.isError)
    return (
      <StepError
        step="profile"
        title="Tell us about your school"
        message={profile.error.message}
        onRetry={() => void profile.refetch()}
      />
    );
  return <ProfileForm profile={profile.data} />;
}
