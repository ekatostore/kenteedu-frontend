"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { ErrorSummary } from "@repo/ui/error-summary";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, CircleAlert, CreditCard, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { env } from "@/config/env";
import { cedis } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import {
  useCreateSchool,
  useSchoolDraft,
  useSchoolOptions,
  useSlugCheck,
  type PlanOption,
  type SchoolDraft,
  type SchoolOptions,
} from "./api";
import {
  databaseNameFor,
  errorsFromApi,
  FIELD_ORDER,
  firstInvoiceText,
  initialValues,
  slugFrom,
  SLUG_PATTERN,
  toInput,
  validate,
  yearlySaving,
  type CreateErrors,
  type CreateField,
  type CreateValues,
} from "./create-form";
import { provisioningPath } from "./school-page";
import { REGIONS } from "./statuses";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = (field: CreateField) => `cs-${field}`;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const headingId = `cs-section-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-6 rounded-2xl border border-line bg-surface-raised p-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10"
    >
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-display-md text-ink">
          {title}
        </h2>
        <p className="font-sans text-body-sm text-muted">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}

/** Waits a moment after typing stops, so the subdomain isn't checked on every key. */
function useDebounced(value: string, delay = 400): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function SlugStatus({ slug, settled }: { slug: string; settled: string }) {
  const check = useSlugCheck(SLUG_PATTERN.test(settled) ? settled : "");
  if (!slug) return <>Where the school, staff and parents sign in.</>;
  if (!SLUG_PATTERN.test(slug)) {
    return <>Lowercase letters, numbers and hyphens; 2 to 40 characters.</>;
  }
  if (slug !== settled || check.isFetching || check.isPending) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Loader2 aria-hidden="true" className="size-3.5 animate-spin" /> Checking…
      </span>
    );
  }
  if (check.data?.available) {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-success">
        <Check aria-hidden="true" className="size-4" /> {check.data.address} is available
      </span>
    );
  }
  if (check.data?.reason) {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-danger">
        <CircleAlert aria-hidden="true" className="size-4" /> {check.data.reason}
      </span>
    );
  }
  return <>We couldn’t check the address. It’s checked again when you create the school.</>;
}

function PlanCard({
  plan,
  term,
  checked,
  saving,
  onChoose,
}: {
  plan: PlanOption;
  term: PlanOption | undefined;
  checked: boolean;
  saving: number | null;
  onChoose: () => void;
}) {
  const yearly = plan.per === "year";
  const perStudentSaving =
    yearly && term ? Number(term.price_per_student) * 3 - Number(plan.price_per_student) : 0;
  const points = [
    "All core modules",
    yearly
      ? perStudentSaving > 0
        ? `Saves ${cedis(perStudentSaving)} per student`
        : "One invoice a year"
      : "Pay as you go, term by term",
    `${plan.grace_days}-day grace period`,
  ];
  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col gap-3 rounded-2xl border bg-surface-raised p-5 font-sans",
        "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
        checked ? "border-success shadow-[inset_0_0_0_1px_var(--color-success)]" : "border-field",
      )}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-3">
          <input
            type="radio"
            name="cs-plan"
            value={plan.code}
            checked={checked}
            onChange={onChoose}
            className="size-5 cursor-pointer accent-success focus-visible:outline-none"
          />
          <span className="text-title text-ink">{plan.label}</span>
        </span>
        {yearly && saving && (
          <span className="rounded-full bg-success-soft px-2.5 py-1 text-micro font-bold text-success-ink">
            Save {saving}%
          </span>
        )}
      </span>
      <span className="flex items-baseline gap-2">
        <span className="font-display text-display-lg text-ink">
          {cedis(plan.price_per_student)}
        </span>
        <span className="text-body-sm text-muted">per student / {plan.per}</span>
      </span>
      <span className="text-body-sm text-muted">
        {yearly
          ? "Billed once at the start of the academic year"
          : "Billed at the start of each term (3 times a year)"}
      </span>
      <span className="flex flex-col gap-1.5">
        {points.map((point) => (
          <span key={point} className="flex items-center gap-2 text-body-sm text-ink">
            <Check aria-hidden="true" className="size-4 shrink-0 text-success" />
            {point}
          </span>
        ))}
      </span>
    </label>
  );
}

function CreateForm({
  options,
  draft,
  requestId,
}: {
  options: SchoolOptions;
  draft: SchoolDraft | undefined;
  requestId: string | null;
}) {
  const router = useRouter();
  const create = useCreateSchool();
  const [values, setValues] = useState<CreateValues>(() => initialValues(options, draft));
  const [slugTouched, setSlugTouched] = useState(Boolean(draft?.slug));
  const [errors, setErrors] = useState<CreateErrors>({});
  const [showSummary, setShowSummary] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);
  const [mode, setMode] = useState<"create" | "draft">("create");
  const summaryRef = useRef<HTMLDivElement>(null);
  const settledSlug = useDebounced(values.slug.trim().toLowerCase());
  const slugCheck = useSlugCheck(SLUG_PATTERN.test(settledSlug) ? settledSlug : "");

  const set = <K extends CreateField>(field: K, value: CreateValues[K]) => {
    setValues((current) => {
      const next = { ...current, [field]: value };
      // The subdomain follows the name until someone types one.
      if (field === "name" && !slugTouched) next.slug = slugFrom(String(value));
      return next;
    });
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  useEffect(() => {
    if (showSummary) summaryRef.current?.focus();
  }, [showSummary]);

  function fail(found: CreateErrors) {
    setErrors(found);
    setShowSummary(false);
    // Re-show so focus moves to the summary each time.
    window.requestAnimationFrame(() => setShowSummary(true));
  }

  function submit(event: { preventDefault(): void }, asDraft: boolean) {
    event.preventDefault();
    setTopError(null);
    setMode(asDraft ? "draft" : "create");
    const found = validate(values);
    const slug = values.slug.trim().toLowerCase();
    if (!found.slug && slugCheck.data?.slug === slug && slugCheck.data.available === false) {
      found.slug = slugCheck.data.reason ?? "That address can’t be used.";
    }
    if (Object.keys(found).length > 0) {
      fail(found);
      return;
    }
    setShowSummary(false);
    create.mutate(toInput(values, { requestId, draft: asDraft }), {
      onSuccess: (school) =>
        router.push(asDraft ? `/schools/${school.id}` : provisioningPath(school.id)),
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setTopError(FALLBACK_ERROR);
          return;
        }
        const fromApi = errorsFromApi(error.fieldErrors);
        if (error.code === "slug_taken") fromApi.slug = error.message;
        if (Object.keys(fromApi).length > 0) fail(fromApi);
        else setTopError(error.message || FALLBACK_ERROR);
      },
    });
  }

  const summary = FIELD_ORDER.filter((field) => errors[field]).map((field) => ({
    id: id(field),
    message: errors[field] as string,
  }));
  const term = options.plans.find((plan) => plan.per === "term");
  const saving = yearlySaving(options);
  const estimate = firstInvoiceText(values, options);
  const root = env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN;

  return (
    <form noValidate onSubmit={(event) => submit(event, false)} className="flex flex-col gap-6">
      {showSummary && summary.length > 0 && (
        <ErrorSummary
          ref={summaryRef}
          errors={summary}
          onSelect={(target) => document.getElementById(target)?.focus()}
        />
      )}
      {topError && (
        <Alert tone="danger" role="alert" title="The school wasn’t created">
          {topError}
        </Alert>
      )}
      {requestId && draft && (
        <Alert tone="info">
          Filled in from the{" "}
          <Link href={`/onboarding/requests/${requestId}`} className="font-bold underline">
            join request
          </Link>
          . Check everything before creating the school. The request moves to “School created” once
          setup finishes.
        </Alert>
      )}

      <Section
        title="School details"
        description="Basic information. The school admin can edit this later."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={id("name")} label="School name" required error={errors.name}>
            {(control) => (
              <Input
                {...control}
                value={values.name}
                autoComplete="off"
                onChange={(event) => set("name", event.target.value)}
              />
            )}
          </Field>
          <Field id={id("school_type")} label="School type" error={errors.school_type}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.school_type}
                onChange={(event) => set("school_type", event.target.value)}
              >
                <option value="">Choose a type</option>
                {options.school_types.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field id={id("region")} label="Region" error={errors.region}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.region}
                onChange={(event) => set("region", event.target.value)}
              >
                <option value="">Choose a region</option>
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field id={id("city")} label="City / town" error={errors.city}>
            {(control) => (
              <Input
                {...control}
                value={values.city}
                onChange={(event) => set("city", event.target.value)}
              />
            )}
          </Field>
          <Field
            id={id("official_email")}
            label="Official email"
            required
            error={errors.official_email}
          >
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="off"
                spellCheck={false}
                value={values.official_email}
                onChange={(event) => set("official_email", event.target.value)}
              />
            )}
          </Field>
          <Field id={id("phone")} label="Phone" required error={errors.phone}>
            {(control) => (
              <Input
                {...control}
                type="tel"
                autoComplete="off"
                value={values.phone}
                onChange={(event) => set("phone", event.target.value)}
                placeholder="030 330 1188"
              />
            )}
          </Field>
        </div>
      </Section>

      <Section title="Web address" description="Where the school, staff and parents sign in.">
        <Field
          id={id("slug")}
          label="Subdomain"
          required
          error={errors.slug}
          hint={<SlugStatus slug={values.slug.trim().toLowerCase()} settled={settledSlug} />}
        >
          {(control) => (
            <div className="flex min-w-0 items-stretch">
              <Input
                {...control}
                value={values.slug}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={40}
                onChange={(event) => {
                  setSlugTouched(true);
                  set("slug", event.target.value.toLowerCase().replace(/\s+/g, ""));
                }}
                className="rounded-r-none"
              />
              <span className="flex items-center rounded-r-md border border-l-0 border-field bg-surface-sunken px-3.5 font-sans text-body-sm whitespace-nowrap text-muted">
                .{root}
              </span>
            </div>
          )}
        </Field>
      </Section>

      <Section
        title="First school administrator"
        description="This person receives an invitation to set a password and finish school setup."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={id("admin_name")} label="Full name" required error={errors.admin_name}>
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={values.admin_name}
                onChange={(event) => set("admin_name", event.target.value)}
              />
            )}
          </Field>
          <Field id={id("admin_email")} label="Email" required error={errors.admin_email}>
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="off"
                spellCheck={false}
                value={values.admin_email}
                onChange={(event) => set("admin_email", event.target.value)}
              />
            )}
          </Field>
          <Field
            id={id("admin_phone")}
            label="Phone"
            optional
            error={errors.admin_phone}
            hint="Gets the invitation by SMS too."
          >
            {(control) => (
              <Input
                {...control}
                type="tel"
                autoComplete="off"
                value={values.admin_phone}
                onChange={(event) => set("admin_phone", event.target.value)}
                placeholder="024 990 1342"
              />
            )}
          </Field>
        </div>
        <Checkbox
          label="Send the invitation by email and SMS when the database is ready"
          checked={values.send_invitation}
          onChange={(event) => set("send_invitation", event.target.checked)}
        />
      </Section>

      <Section
        title="Subscription plan"
        description="Choose how this school pays. You can switch plans at renewal."
      >
        <fieldset className="min-w-0">
          <legend className="sr-only">Plan</legend>
          <div id={id("plan")} tabIndex={-1} className="grid gap-4 md:grid-cols-2">
            {options.plans.map((plan) => (
              <PlanCard
                key={plan.code}
                plan={plan}
                term={term}
                saving={saving}
                checked={values.plan === plan.code}
                onChoose={() => set("plan", plan.code)}
              />
            ))}
          </div>
          {errors.plan && (
            <p className="mt-2 text-caption font-semibold text-danger">{errors.plan}</p>
          )}
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field
            id={id("estimated_students")}
            label="Estimated students"
            required
            error={errors.estimated_students}
            hint="Billing uses the actual number enrolled."
          >
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.estimated_students}
                onChange={(event) => set("estimated_students", event.target.value)}
              />
            )}
          </Field>
          <Field id={id("starts_on")} label="Start date" required error={errors.starts_on}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.starts_on}
                onChange={(event) => set("starts_on", event.target.value)}
              />
            )}
          </Field>
          <Field id={id("trial_days")} label="Free trial" error={errors.trial_days}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.trial_days}
                onChange={(event) => set("trial_days", event.target.value)}
              >
                {options.trial_days.map((days) => (
                  <option key={days} value={days}>
                    {days === 0 ? "None" : `${days} days`}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field id={id("discount")} label="Discount" error={errors.discount}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.discount}
                onChange={(event) => set("discount", event.target.value)}
              >
                {options.discounts.map((discount) => (
                  <option key={discount.code} value={discount.code}>
                    {discount.percent ? `${discount.label} (${discount.percent}%)` : discount.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
        {estimate && (
          <p
            aria-live="polite"
            className="flex items-start gap-3 rounded-lg bg-info-soft px-4 py-3.5 font-sans text-body-sm text-info-ink"
          >
            <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <span>
              <strong>First invoice:</strong> {estimate}
            </span>
          </p>
        )}
      </Section>

      <Section
        title="Database"
        description="Every school gets its own database. Data is never shared between schools."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="cs-database-name" label="Database name" hint="Made from the subdomain.">
            {(control) => (
              <Input
                {...control}
                readOnly
                value={databaseNameFor(values.slug.trim().toLowerCase())}
                className="font-mono"
              />
            )}
          </Field>
          <Field id={id("database_server")} label="Cluster" error={errors.database_server}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.database_server}
                disabled={options.servers.length < 2}
                onChange={(event) => set("database_server", event.target.value)}
              >
                {options.servers.map((server) => (
                  <option key={server.name} value={server.name}>
                    {server.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {options.schema_version && (
            <Field
              id="cs-schema"
              label="Schema version"
              hint="New schools always start on the latest."
            >
              {(control) => (
                <Input {...control} readOnly value={`${options.schema_version} (latest)`} />
              )}
            </Field>
          )}
        </div>
        <Checkbox
          label="Seed defaults: roles, GES grading scale, Ghana Basic class template"
          checked={values.seed_defaults}
          onChange={(event) => set("seed_defaults", event.target.checked)}
        />
      </Section>

      <Section
        title="Modules allowed"
        description="Optional modules this school may turn on. The school chooses which to use during setup."
      >
        <fieldset className="min-w-0">
          <legend className="sr-only">Modules allowed</legend>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {options.optional_modules.map((module, index) => (
              <Checkbox
                key={module.id}
                id={index === 0 ? id("allowed_modules") : undefined}
                label={module.label}
                checked={values.allowed_modules.includes(module.id)}
                onChange={(event) =>
                  set(
                    "allowed_modules",
                    event.target.checked
                      ? options.optional_modules
                          .map((m) => m.id)
                          .filter((m) => m === module.id || values.allowed_modules.includes(m))
                      : values.allowed_modules.filter((m) => m !== module.id),
                  )
                }
              />
            ))}
          </div>
          {errors.allowed_modules && (
            <p className="mt-2 text-caption font-semibold text-danger">{errors.allowed_modules}</p>
          )}
        </fieldset>
      </Section>

      <div className="flex flex-col-reverse gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:flex-row sm:items-center sm:justify-end">
        <Button asChild variant="ghost" className="text-success">
          <Link href={requestId ? `/onboarding/requests/${requestId}` : "/schools"}>Cancel</Link>
        </Button>
        <Button
          variant="outline"
          loading={create.isPending && mode === "draft"}
          loadingText="Saving…"
          disabled={create.isPending && mode === "create"}
          onClick={(event) => submit(event, true)}
        >
          Save as draft
        </Button>
        <Button
          type="submit"
          loading={create.isPending && mode === "create"}
          loadingText="Creating…"
          disabled={create.isPending && mode === "draft"}
        >
          <Check aria-hidden="true" /> Create school &amp; database
        </Button>
      </div>
    </form>
  );
}

function CreateSchool() {
  const params = useSearchParams();
  const raw = params.get("request");
  const requestId = raw && UUID.test(raw) ? raw : null;
  const options = useSchoolOptions();
  const draft = useSchoolDraft(requestId);

  const loading = options.isPending || (requestId !== null && draft.isPending);
  const error = options.error ?? (requestId !== null ? draft.error : null);

  return (
    <>
      <PageHeader
        eyebrow="Tenants / Create school"
        title="Create a school"
        description="Creates the school account, a dedicated database and the first admin login."
      />
      {loading && (
        <div role="status" aria-label="Loading the form" className="flex flex-col gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      )}
      {!loading && error && (
        <div className="flex max-w-xl flex-col gap-4">
          <Alert tone="danger" role="alert" title="We couldn’t load the form">
            {error.message}
          </Alert>
          <Button
            variant="outline"
            className="self-start"
            onClick={() => {
              void options.refetch();
              if (requestId) void draft.refetch();
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {!loading && !error && options.data && (
        <CreateForm options={options.data} draft={draft.data} requestId={requestId} />
      )}
    </>
  );
}

/** Screen 02/04. With ?request=<id>, it starts from that join request. */
export function CreateSchoolPage() {
  return (
    <RequiresPermission permission="schools.manage" title="Create a school">
      <CreateSchool />
    </RequiresPermission>
  );
}
