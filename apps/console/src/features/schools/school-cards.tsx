"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Skeleton } from "@repo/ui/skeleton";
import { DatabaseBackup, Pencil, RefreshCw } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { invoiceTone } from "@/features/billing/statuses";
import { bytes, cedis, dayMonth, longDate, parseDay, stamp } from "@/lib/format";

import {
  useBackupNow,
  useLastBackup,
  useRunMigration,
  useSchoolInvoices,
  type SchoolDetail,
  type SchoolOptions,
} from "./api";
import { DATABASE_TONES, planBadge } from "./statuses";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="font-sans text-caption text-muted">{label}</dt>
      <dd className="font-sans text-body-sm font-semibold break-words text-ink">{children}</dd>
    </div>
  );
}

function Facts({ children }: { children: ReactNode }) {
  return <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{children}</dl>;
}

function day(value: string | null): string {
  return value ? longDate(parseDay(value)).replace(/^\w+ /, "") : "—";
}

export function SubscriptionCard({
  school,
  onChangePlan,
  onIssueInvoice,
  onExtend,
}: {
  school: SchoolDetail;
  onChangePlan: () => void;
  onIssueInvoice: () => void;
  onExtend: () => void;
}) {
  const { can } = useSession();
  const billing =
    can("billing.manage") && school.status !== "draft" && school.status !== "archived";
  const subscription = school.subscription;
  const plan = planBadge(subscription?.plan_label ?? null);
  return (
    <Card aria-labelledby="subscription-heading">
      <CardHeader>
        <CardTitle id="subscription-heading">Subscription</CardTitle>
        {plan && <Badge tone={plan.tone}>{plan.label}</Badge>}
      </CardHeader>
      {subscription ? (
        <div className="flex flex-col gap-5">
          <Facts>
            <Fact label="Plan">
              {subscription.plan_label} · {cedis(subscription.price_per_student)} / student
            </Fact>
            <Fact label="Status">{subscription.status_label}</Fact>
            <Fact label="Estimated students">
              {subscription.estimated_students?.toLocaleString("en-GH") ?? "—"}
            </Fact>
            <Fact label="Started">{day(subscription.starts_on)}</Fact>
            {subscription.trial_ends_on && (
              <Fact label="Trial ends">{day(subscription.trial_ends_on)}</Fact>
            )}
            <Fact label="Renews">{day(subscription.renews_on)}</Fact>
            <Fact label="Grace period">{subscription.grace_days} days</Fact>
          </Facts>
          {subscription.trial_ends_on && subscription.first_invoice && (
            <p className="rounded-lg bg-info-soft px-4 py-3 font-sans text-body-sm text-info-ink">
              <strong>First invoice:</strong> {subscription.first_invoice.sentence}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {billing && (
              <>
                <Button variant="outline" size="sm" onClick={onChangePlan}>
                  Change plan
                </Button>
                <Button variant="outline" size="sm" onClick={onIssueInvoice}>
                  Issue invoice
                </Button>
                <Button variant="outline" size="sm" onClick={onExtend}>
                  Extend trial / grace
                </Button>
              </>
            )}
            {(can("billing.view") || can("billing.manage")) && (
              <Link
                href={`/billing/invoices?school=${school.id}`}
                className="font-sans text-body-sm font-bold text-success underline underline-offset-2"
              >
                Invoices and payments
              </Link>
            )}
          </div>
        </div>
      ) : (
        <p className="font-sans text-body-sm text-muted">No subscription yet.</p>
      )}
    </Card>
  );
}

function LastBackup({ schoolId }: { schoolId: string }) {
  const backups = useLastBackup(schoolId, true);
  if (backups.isPending) return <Skeleton className="h-5 w-32" />;
  const last = backups.data?.results[0];
  if (!last) return <>None yet</>;
  if (last.status === "running") return <>Running now…</>;
  return (
    <>
      {stamp(last.started_at)} · {last.status === "succeeded" ? "ok" : last.status_label}
    </>
  );
}

export function DatabaseCard({ school }: { school: SchoolDetail }) {
  const { can } = useSession();
  const manage = can("databases.manage");
  const db = school.database;
  const backup = useBackupNow(school.id);
  const migrate = useRunMigration(school.id);
  const created = db.status !== "pending" && db.status !== "archived";

  return (
    <Card aria-labelledby="database-heading">
      <CardHeader>
        <CardTitle id="database-heading">Database</CardTitle>
        <Badge tone={DATABASE_TONES[db.status]}>{db.status_label}</Badge>
      </CardHeader>
      <div className="flex flex-col gap-5">
        <Facts>
          <Fact label="Database">
            <span className="font-mono">{db.name}</span>
          </Fact>
          <Fact label="Cluster">{db.server_label}</Fact>
          <Fact label="Size">{bytes(db.size_bytes)}</Fact>
          <Fact label="Schema version">
            {db.schema_version || "—"}
            {created && (db.up_to_date ? " · up to date" : " · behind")}
          </Fact>
          {manage && created && (
            <Fact label="Last backup">
              <LastBackup schoolId={school.id} />
            </Fact>
          )}
        </Facts>

        {manage && created && (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              loading={backup.isPending}
              loadingText="Starting…"
              onClick={() => backup.mutate()}
            >
              <DatabaseBackup aria-hidden="true" /> Back up now
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-success"
              loading={migrate.isPending}
              loadingText="Starting…"
              onClick={() => migrate.mutate()}
            >
              <RefreshCw aria-hidden="true" /> Run migration
            </Button>
          </div>
        )}
        {backup.isSuccess && (
          <p role="status" className="font-sans text-body-sm text-success">
            Backup started. It shows here when it finishes.
          </p>
        )}
        {migrate.isSuccess && (
          <p role="status" className="font-sans text-body-sm text-success">
            Migration started. The database shows “Migrating” until it’s done.
          </p>
        )}
        {(backup.isError || migrate.isError) && (
          <Alert tone="danger" role="alert">
            {(backup.error ?? migrate.error)?.message}
          </Alert>
        )}
      </div>
    </Card>
  );
}

export function ModulesCard({
  school,
  modules,
  onEdit,
}: {
  school: SchoolDetail;
  modules: SchoolOptions["optional_modules"] | undefined;
  onEdit: () => void;
}) {
  const { can } = useSession();
  const allowed = new Set(school.allowed_modules);
  return (
    <Card aria-labelledby="modules-heading">
      <CardHeader>
        <CardTitle id="modules-heading">Modules &amp; admins</CardTitle>
        {can("schools.manage") && modules && (
          <Button variant="ghost" size="sm" className="text-success" onClick={onEdit}>
            <Pencil aria-hidden="true" /> Edit modules
          </Button>
        )}
      </CardHeader>
      <div className="flex flex-col gap-5">
        {modules ? (
          <ul className="flex flex-wrap gap-2" aria-label="Optional modules">
            {modules.map((module) => (
              <li key={module.id}>
                <Badge tone={allowed.has(module.id) ? "success" : "neutral"}>
                  {module.label}
                  {allowed.has(module.id) ? "" : " · not allowed"}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Skeleton className="h-8 rounded-lg" />
        )}
        <ul className="flex flex-col border-t border-line">
          {school.admins.map((admin) => (
            <li
              key={admin.email || admin.full_name}
              className="flex items-center gap-3 border-b border-line py-4 font-sans last:border-0"
            >
              <Avatar name={admin.full_name || admin.email} />
              <div className="min-w-0">
                <p className="text-body-sm font-bold text-ink">{admin.full_name || "—"}</p>
                <p className="text-caption break-words text-muted">
                  {admin.role_label}
                  {admin.email && ` · ${admin.email}`}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="font-sans text-caption text-muted">
          The school chooses which allowed modules to switch on during setup.
        </p>
      </div>
    </Card>
  );
}

export function DetailsCard({
  school,
  schoolTypes,
  onEdit,
}: {
  school: SchoolDetail;
  schoolTypes: SchoolOptions["school_types"] | undefined;
  onEdit: () => void;
}) {
  const { can } = useSession();
  const type = schoolTypes?.find((option) => option.value === school.school_type)?.label;
  return (
    <Card aria-labelledby="details-heading">
      <CardHeader>
        <CardTitle id="details-heading">School details</CardTitle>
        {can("schools.manage") && schoolTypes && (
          <Button variant="ghost" size="sm" className="text-success" onClick={onEdit}>
            <Pencil aria-hidden="true" /> Edit
          </Button>
        )}
      </CardHeader>
      <Facts>
        <Fact label="School type">{type ?? (school.school_type || "—")}</Fact>
        <Fact label="Region">{school.region || "—"}</Fact>
        <Fact label="City / town">{school.city || "—"}</Fact>
        <Fact label="Phone">{school.phone_display || school.phone || "—"}</Fact>
        <Fact label="Official email">{school.official_email || "—"}</Fact>
        <Fact label="Created">{dayMonth(new Date(school.created_at))}</Fact>
      </Facts>
    </Card>
  );
}

export function InvoicesCard({ schoolId }: { schoolId: string }) {
  const invoices = useSchoolInvoices(schoolId, true);
  return (
    <Card aria-labelledby="invoices-heading">
      <CardHeader>
        <CardTitle id="invoices-heading">Platform invoices</CardTitle>
      </CardHeader>
      {invoices.isPending && <Skeleton className="h-32 rounded-lg" />}
      {invoices.isError && (
        <p className="font-sans text-body-sm text-danger">We couldn’t load the invoices.</p>
      )}
      {invoices.data && invoices.data.results.length === 0 && (
        <p className="font-sans text-body-sm text-muted">No invoices yet.</p>
      )}
      {invoices.data && invoices.data.results.length > 0 && (
        <div className="relative -mx-2 overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left font-sans">
            <caption className="sr-only">This school’s latest platform invoices</caption>
            <thead>
              <tr className="border-b border-line text-micro font-bold tracking-[0.08em] text-muted uppercase">
                <th scope="col" className="px-2 py-3">
                  Invoice
                </th>
                <th scope="col" className="px-2 py-3">
                  Period
                </th>
                <th scope="col" className="px-2 py-3 text-right">
                  Amount
                </th>
                <th scope="col" className="px-2 py-3">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.data.results.map((invoice) => (
                <tr key={invoice.number} className="border-b border-line last:border-0">
                  <td className="px-2 py-3.5 text-body-sm">
                    <Link
                      href={`/billing/invoices/${encodeURIComponent(invoice.number)}`}
                      className="font-semibold text-success underline-offset-2 hover:underline"
                    >
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="px-2 py-3.5 text-body-sm text-ink">{invoice.period || "—"}</td>
                  <td className="px-2 py-3.5 text-right text-body-sm font-bold whitespace-nowrap text-ink tabular-nums">
                    {cedis(invoice.total)}
                  </td>
                  <td className="px-2 py-3.5">
                    <Badge tone={invoiceTone(invoice.status)}>{invoice.status_label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
