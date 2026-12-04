"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { Check } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { clock, dayMonth } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import { useBackupStatus, useSaveSettings, useSettings, type PlatformSettings } from "./api";
import {
  LOCKOUT_CHOICES,
  MAX_ALERT_EMAILS,
  settingsChanges,
  settingsErrorsFromApi,
  settingsForm,
  SUPPORT_SIGN_IN,
  validateSettings,
  type SettingsErrors,
  type SettingsForm,
  type SupportSignIn,
} from "./settings-form";

const TABS = [
  { key: "general", label: "General" },
  { key: "messaging", label: "Messaging" },
  { key: "payments", label: "Payments" },
  { key: "domains", label: "Domains" },
  { key: "security", label: "Backups & security" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

/** Which tab each editable field is on, so a problem on another tab can be pointed to. */
const FIELD_TAB: Record<keyof SettingsForm, TabKey> = {
  company_name: "general",
  company_tin: "general",
  support_phone: "general",
  support_email: "general",
  onboarding_alert_emails: "messaging",
  custom_domains_enabled: "domains",
  support_sign_in: "security",
  require_two_step_for_school_admins: "security",
  lockout_threshold: "security",
};

function tabFrom(value: string | null): TabKey {
  return TABS.find((tab) => tab.key === value)?.key ?? "general";
}

function Tabs({ current }: { current: TabKey }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="tab-strip mb-6">
      <ul className="flex min-w-max gap-2">
        {TABS.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.key === "general" ? pathname : `${pathname}?tab=${tab.key}`}
              scroll={false}
              aria-current={tab.key === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                tab.key === current
                  ? "border-accent font-bold text-ink"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 02/18's section card: what it's for on the left, the settings on the right. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card className="grid gap-6 lg:grid-cols-[18rem_1fr]" aria-label={title}>
      <div className="font-sans">
        <h2 className="text-display-md text-ink">{title}</h2>
        <p className="mt-1 text-body-sm text-muted">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </Card>
  );
}

/** A value set in the API's environment on Render: shown, not edited here. */
function Fixed({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5 font-sans">
      <dt className="text-label text-ink-soft">{label}</dt>
      <dd className="flex min-h-12 items-center rounded-lg border border-line bg-surface-muted px-4 text-body-sm text-ink">
        {value || "—"}
      </dd>
      {hint && <dd className="text-caption text-muted">{hint}</dd>}
    </div>
  );
}

const ENV_HINT = "Set in the API’s environment on Render.";

function BackupsSummary({ allowed }: { allowed: boolean }) {
  const status = useBackupStatus(allowed);
  if (!allowed) {
    return (
      <p className="font-sans text-body-sm text-muted">
        Backups run every night at 02:00 (Ghana time). Your role can’t see their details.
      </p>
    );
  }
  if (status.isPending) return <Skeleton className="h-20 rounded-lg" />;
  if (status.isError) {
    return (
      <Alert tone="warning" role="alert">
        We couldn’t load the backup status: {status.error.message}
      </Alert>
    );
  }
  const night = status.data.last_night;
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <Fixed label="Default backup schedule" value="Every night at 02:00 (Ghana time)" />
      <Fixed
        label="Backup storage"
        value={
          <span className="flex flex-wrap items-center gap-2">
            {status.data.storage}
            {status.data.configured ? (
              <Badge tone="success">Encrypted</Badge>
            ) : (
              <Badge tone="warning">Not set up</Badge>
            )}
          </span>
        }
        hint={ENV_HINT}
      />
      <Fixed
        label="Last night"
        value={
          night.started_at
            ? `${night.succeeded} succeeded${night.failed ? ` · ${night.failed} failed` : ""}${night.running ? ` · ${night.running} still running` : ""}`
            : "No nightly backup yet"
        }
      />
      <Fixed
        label="Last restore drill"
        value={
          status.data.last_drill
            ? `${status.data.last_drill.status_label}${status.data.last_drill.school ? ` · ${status.data.last_drill.school.name}` : ""}${status.data.last_drill.started_at ? ` · ${dayMonth(new Date(status.data.last_drill.started_at))}` : ""}`
            : "None yet (they run on Sundays)"
        }
      />
    </dl>
  );
}

function SettingsEditor({ settings, tab }: { settings: PlatformSettings; tab: TabKey }) {
  const { can } = useSession();
  const pathname = usePathname();
  const manage = can("settings.manage");
  const save = useSaveSettings();
  const [base, setBase] = useState(settings);
  const [form, setForm] = useState(() => settingsForm(settings));
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saved, setSaved] = useState(false);

  const dirty = JSON.stringify(form) !== JSON.stringify(settingsForm(base));
  // Saved elsewhere (another tab, another person) while nothing is being edited here.
  if (settings !== base && !dirty) {
    setBase(settings);
    setForm(settingsForm(settings));
  }

  function set<K extends keyof SettingsForm>(field: K, value: SettingsForm[K]) {
    setSaved(false);
    setForm((current) => ({ ...current, [field]: value }));
  }

  function discard() {
    setForm(settingsForm(base));
    setErrors({});
    save.reset();
  }

  function submit() {
    setSaved(false);
    const found = validateSettings(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const changes = settingsChanges(form, base);
    if (Object.keys(changes).length === 0) {
      setForm(settingsForm(base));
      return;
    }
    save.mutate(changes, {
      onSuccess: (next) => {
        setBase(next);
        setForm(settingsForm(next));
        setSaved(true);
      },
      onError: (error) => {
        if (error instanceof ApiError) setErrors(settingsErrorsFromApi(error.fieldErrors));
      },
    });
  }

  const problemTabs = TABS.filter((option) =>
    (Object.keys(errors) as (keyof SettingsForm)[]).some(
      (field) => FIELD_TAB[field] === option.key,
    ),
  );
  const elsewhere = problemTabs.filter((option) => option.key !== tab);

  return (
    <div className="flex flex-col gap-6">
      {!manage && (
        <Alert tone="info">Only a Platform Super Admin can change platform settings.</Alert>
      )}

      {tab === "general" && (
        <Section title="Company" description="Appears on platform invoices and emails.">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Company name" required error={errors.company_name}>
              {(control) => (
                <Input
                  {...control}
                  maxLength={150}
                  disabled={!manage}
                  value={form.company_name}
                  onChange={(event) => set("company_name", event.target.value)}
                />
              )}
            </Field>
            <Field
              label="TIN"
              optional
              error={errors.company_tin}
              hint="Ghana Revenue Authority TIN"
            >
              {(control) => (
                <Input
                  {...control}
                  maxLength={30}
                  disabled={!manage}
                  spellCheck={false}
                  value={form.company_tin}
                  onChange={(event) => set("company_tin", event.target.value)}
                />
              )}
            </Field>
            <Field label="Support phone" optional error={errors.support_phone}>
              {(control) => (
                <Input
                  {...control}
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  disabled={!manage}
                  value={form.support_phone}
                  onChange={(event) => set("support_phone", event.target.value)}
                />
              )}
            </Field>
            <Field label="Support email" optional error={errors.support_email}>
              {(control) => (
                <Input
                  {...control}
                  type="email"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={!manage}
                  value={form.support_email}
                  onChange={(event) => set("support_email", event.target.value)}
                />
              )}
            </Field>
          </div>
        </Section>
      )}

      {tab === "messaging" && (
        <Section title="Messaging" description="Shared SMS and email providers for all schools.">
          <dl className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Fixed label="SMS provider" value={settings.messaging.sms_provider} hint={ENV_HINT} />
            <Fixed
              label="Default sender ID"
              value={settings.messaging.sms_sender_id}
              hint={ENV_HINT}
            />
            <Fixed
              label="Email provider"
              value={settings.messaging.email_provider}
              hint={ENV_HINT}
            />
            <Fixed label="Emails come from" value={settings.messaging.from_address} />
          </dl>
          <Field
            label="Onboarding alerts go to"
            optional
            error={errors.onboarding_alert_emails}
            hint={`Shared inboxes that hear about every new join request, on top of the team’s own notifications. One per line, up to ${MAX_ALERT_EMAILS}.`}
            className="max-w-xl"
          >
            {(control) => (
              <Textarea
                {...control}
                rows={3}
                spellCheck={false}
                disabled={!manage}
                value={form.onboarding_alert_emails}
                onChange={(event) => set("onboarding_alert_emails", event.target.value)}
              />
            )}
          </Field>
        </Section>
      )}

      {tab === "payments" && (
        <Section
          title="Payments"
          description="How schools pay for KenteEdu and what their invoices say."
        >
          <p className="max-w-2xl font-sans text-body-sm text-ink-soft">
            Prices, the grace period before a school goes read-only, the company address and the
            bank details printed on every invoice are kept with the plans, on{" "}
            {can("billing.view") ? (
              <Link
                href="/billing/pricing"
                className="font-bold text-success underline underline-offset-2"
              >
                Plans &amp; pricing
              </Link>
            ) : (
              "Plans & pricing"
            )}
            . Card and mobile money payments go through Paystack, whose keys are set in the API’s
            environment on Render.
          </p>
        </Section>
      )}

      {tab === "domains" && (
        <Section title="Domains" description="Where schools are served.">
          <dl className="grid gap-5 md:grid-cols-2">
            <Fixed
              label="Base domain"
              value={settings.domains.base_domain}
              hint={`Each school is at its-name.${settings.domains.base_domain || "kenteedu.com"}. ${ENV_HINT}`}
            />
            <Fixed
              label="Reserved subdomains"
              value={settings.domains.reserved_subdomains.join(", ")}
              hint="No school can take these addresses."
            />
          </dl>
          <Checkbox
            label="Allow schools to use a custom domain (add-on)"
            description="Schools that buy the add-on can serve KenteEdu from their own address, like portal.theirschool.edu.gh."
            disabled={!manage}
            checked={form.custom_domains_enabled}
            onChange={(event) => set("custom_domains_enabled", event.target.checked)}
          />
        </Section>
      )}

      {tab === "security" && (
        <>
          <Section title="Backups" description="Applies to every tenant database.">
            <BackupsSummary allowed={can("databases.manage")} />
          </Section>
          <Section title="Security" description="Rules for support access and for signing in.">
            <Field
              label="Support sign-in"
              error={errors.support_sign_in}
              hint="Who may use “Sign in as support” on a school, and whether its admin must allow it first. Every session is recorded in that school’s audit log."
              className="max-w-xl"
            >
              {(control) => (
                <NativeSelect
                  {...control}
                  disabled={!manage}
                  value={form.support_sign_in}
                  onChange={(event) => set("support_sign_in", event.target.value as SupportSignIn)}
                >
                  {SUPPORT_SIGN_IN.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Checkbox
              label="Require two-step verification for all school admins"
              description="Applies to the admin accounts of every school."
              disabled={!manage}
              checked={form.require_two_step_for_school_admins}
              onChange={(event) => set("require_two_step_for_school_admins", event.target.checked)}
            />
            <Field
              label="Lock console accounts after"
              error={errors.lockout_threshold}
              hint="Failed sign-ins in a row before a team member is locked out for 15 minutes."
              className="max-w-xs"
            >
              {(control) => (
                <NativeSelect
                  {...control}
                  disabled={!manage}
                  value={String(form.lockout_threshold)}
                  onChange={(event) => set("lockout_threshold", Number(event.target.value))}
                >
                  {LOCKOUT_CHOICES.map((choice) => (
                    <option key={choice} value={choice}>
                      {choice} failed sign-ins
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </Section>
        </>
      )}

      {base.updated_by && base.updated_at && (
        <p className="font-sans text-caption text-muted">
          Last changed by {base.updated_by} on {dayMonth(new Date(base.updated_at))} at{" "}
          {clock(base.updated_at)}.
        </p>
      )}

      {manage && (
        <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
          <div role="status" className="mr-auto font-sans text-body-sm text-muted">
            {elsewhere.length > 0 ? (
              <span className="text-danger">
                Fix the problems on{" "}
                {elsewhere.map((option, index) => (
                  <span key={option.key}>
                    {index > 0 && (index === elsewhere.length - 1 ? " and " : ", ")}
                    <Link
                      href={option.key === "general" ? pathname : `${pathname}?tab=${option.key}`}
                      scroll={false}
                      className="font-bold underline underline-offset-2"
                    >
                      {option.label}
                    </Link>
                  </span>
                ))}
                .
              </span>
            ) : save.isError ? (
              ""
            ) : saved && !dirty ? (
              "Settings saved."
            ) : dirty ? (
              "You have unsaved changes."
            ) : (
              ""
            )}
          </div>
          {save.isError && (
            <Alert tone="danger" role="alert" className="mr-auto">
              {save.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          <Button variant="ghost" className="text-success" disabled={!dirty} onClick={discard}>
            Discard
          </Button>
          <Button loading={save.isPending} loadingText="Saving…" disabled={!dirty} onClick={submit}>
            <Check aria-hidden="true" /> Save settings
          </Button>
        </div>
      )}
    </div>
  );
}

function SettingsContent() {
  const params = useSearchParams();
  const tab = tabFrom(params.get("tab"));
  const settings = useSettings();
  return (
    <>
      <PageHeader
        eyebrow="Platform / Settings"
        title="Platform settings"
        description="Defaults for all schools on KenteEdu"
        className="mb-5"
      />
      <Tabs current={tab} />
      {settings.isPending && (
        <div role="status" aria-label="Loading settings" className="flex flex-col gap-6">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      )}
      {settings.isError && (
        <Alert tone="danger" role="alert" title="We couldn’t load the settings">
          {settings.error.message}
        </Alert>
      )}
      {settings.data && <SettingsEditor settings={settings.data} tab={tab} />}
    </>
  );
}

/** Screen 02/18. Everyone with settings.view can read them; only the Super Admin saves. */
export function SettingsPage() {
  return (
    <RequiresPermission permission="settings.view" title="Platform settings">
      <SettingsContent />
    </RequiresPermission>
  );
}
