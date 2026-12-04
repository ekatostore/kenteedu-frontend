"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Check, CreditCard, Download, Pencil } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { SettingsFrame, TabError, TabLoading } from "@/features/settings/settings-shell";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, count, dayMonth, longDate } from "@/lib/format";
import { downloadFile } from "@/lib/download";

import {
  useBilling,
  useSwitchPlan,
  useVerifyCheckout,
  type BillingInvoice,
  type BillingPage,
  type BillingPlan,
} from "./api";
import { BillingDetailsDialog } from "./details-dialog";
import { primaryAction, verificationText } from "./renew-form";

const RENEW = "/settings/subscription/renew";

const STATUS_TONE: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = {
  paid: "success",
  part_paid: "warning",
  sent: "info",
  trial: "neutral",
  overdue: "danger",
  overdue_read_only: "danger",
  overdue_locked: "danger",
  void: "neutral",
};

const SUBSCRIPTION_TONE: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = {
  active: "success",
  trial: "info",
  read_only: "danger",
  locked: "danger",
  cancelled: "neutral",
};

/** "10 Sep 2026". */
function dayMonthYear(value: string): string {
  return `${dayMonth(value)} ${value.slice(0, 4)}`;
}

/** "8 Sep – 18 Dec 2026". */
function range(starts: string | null, ends: string | null): string {
  if (!starts || !ends) return "";
  return `${dayMonth(starts)} – ${dayMonth(ends)} ${ends.slice(0, 4)}`;
}

/** Back from Paystack: ?checkout=<reference>. */
function CheckoutReturn({ reference }: { reference: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const verify = useVerifyCheckout(reference);
  const dismiss = () => router.replace(pathname, { scroll: false });

  if (verify.isPending) {
    return (
      <Alert tone="info" role="status" title="Checking your payment…">
        This takes a moment.
      </Alert>
    );
  }
  if (verify.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t check that payment">
        <div className="flex flex-col gap-2">
          <p>{verify.error.message || FALLBACK_ERROR}</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => void verify.refetch()}>
              Check again
            </Button>
            <Button size="sm" variant="ghost" onClick={dismiss}>
              Dismiss
            </Button>
          </div>
        </div>
      </Alert>
    );
  }
  const text = verificationText(verify.data.status, verify.data.receipt_number);
  return (
    <Alert
      tone={text.tone}
      role={text.tone === "danger" ? "alert" : "status"}
      title={`${text.title} · ${cedis(verify.data.amount)} · ${verify.data.invoice}`}
    >
      <div className="flex flex-col gap-2">
        <p>{text.body}</p>
        <div className="flex gap-2">
          {text.tone === "danger" && (
            <Button size="sm" asChild>
              <Link href={RENEW}>Try again</Link>
            </Button>
          )}
          {verify.data.status !== "pending" && (
            <Button size="sm" variant="ghost" onClick={dismiss}>
              Dismiss
            </Button>
          )}
        </div>
      </div>
    </Alert>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="font-sans text-body-sm text-on-dark-muted">{label}</dt>
      <dd className="font-display text-display-md text-white tabular-nums">{children}</dd>
    </div>
  );
}

function Hero({ page, canPay }: { page: BillingPage; canPay: boolean }) {
  const sub = page.subscription;
  if (!sub) return null;
  const current = page.plans.find((plan) => plan.current);
  const other = page.plans.find((plan) => !plan.current);
  const next = sub.next_invoice;
  const periodText = [
    sub.period.label.split(" · ")[0],
    range(sub.period.starts_on, sub.period.ends_on),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <section
      aria-labelledby="plan-heading"
      className="overflow-hidden rounded-3xl bg-ink-deep text-on-dark"
    >
      <div className="flex flex-col gap-6 px-6 py-7 sm:px-10 sm:py-9 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-2">
          <p className="font-sans text-eyebrow tracking-[0.12em] text-on-dark-muted uppercase">
            Your subscription
          </p>
          <h2 id="plan-heading" className="text-display-xl text-white">
            {sub.plan.label}
          </h2>
          <p className="flex flex-wrap items-center gap-2 font-sans text-body text-on-dark">
            {periodText}
            <Badge tone={SUBSCRIPTION_TONE[sub.status] ?? "neutral"}>
              {sub.status_label || sub.status}
            </Badge>
          </p>
          {sub.next_plan && (
            <p className="font-sans text-body-sm text-accent">
              {`Switches to the ${sub.next_plan.label} at renewal.`}
            </p>
          )}
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {sub.renews_on && <Figure label="Renews">{dayMonth(sub.renews_on)}</Figure>}
          {sub.students_billed !== null && (
            <Figure label="Students billed">{count(sub.students_billed)}</Figure>
          )}
          {next && (
            <Figure label={next.estimate ? "Next invoice (estimate)" : "Next invoice"}>
              {cedis(next.amount)}
            </Figure>
          )}
        </dl>
        {canPay && (
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={RENEW}>{primaryAction(page.notice, current?.per)}</Link>
            </Button>
            {other && (
              <Button asChild variant="outline">
                <Link href={`${RENEW}?plan=${encodeURIComponent(other.code)}`}>Change plan</Link>
              </Button>
            )}
          </div>
        )}
      </div>
      <KenteStripe size="sm" />
    </section>
  );
}

function PlanCard({
  plan,
  nextPlan,
  canEdit,
  renewsOn,
}: {
  plan: BillingPlan;
  nextPlan: string | null;
  canEdit: boolean;
  renewsOn: string | null;
}) {
  const switchPlan = useSwitchPlan();
  const failure = switchPlan.error;
  return (
    <section
      aria-labelledby={`plan-${plan.code}`}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-surface-raised p-6 sm:p-7",
        plan.current ? "border-2 border-success" : "border-line",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 id={`plan-${plan.code}`} className="text-title font-bold text-ink">
          {plan.label}
        </h3>
        {plan.current ? (
          <Badge tone="success">Current plan</Badge>
        ) : plan.saving_percent > 0 ? (
          <Badge tone="accent">{`Save ${plan.saving_percent}%`}</Badge>
        ) : null}
      </div>
      <p className="flex flex-wrap items-baseline gap-2">
        <span className="font-display text-display-xl text-ink">
          {plan.price_display || cedis(plan.price_per_student)}
        </span>
        <span className="font-sans text-body-sm text-muted">{plan.unit}</span>
      </p>
      {plan.blurb && <p className="font-sans text-body-sm text-ink-soft">{plan.blurb}</p>}
      <ul className="flex flex-col gap-1.5 font-sans text-body-sm text-ink">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
        {plan.action === "current" && (
          <p className="inline-flex min-h-11 items-center rounded-lg border border-field px-4 font-sans text-body-sm font-bold text-ink">
            {nextPlan ? "Current until renewal" : "Current plan"}
          </p>
        )}
        {plan.action === "switching" && (
          <>
            <p className="font-sans text-body-sm font-bold text-success">
              {renewsOn ? `Switching on ${longDate(renewsOn)}` : "Switching at renewal"}
            </p>
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                loading={switchPlan.isPending}
                loadingText="Cancelling…"
                onClick={() => switchPlan.mutate(null)}
              >
                Cancel the switch
              </Button>
            )}
          </>
        )}
        {plan.action === "switch_at_renewal" && canEdit && (
          <Button
            variant="brand"
            loading={switchPlan.isPending}
            loadingText="Saving…"
            onClick={() => switchPlan.mutate(plan.code)}
          >
            Switch at renewal
          </Button>
        )}
      </div>
      {failure && (
        <Alert tone="danger" role="alert">
          {failure instanceof ApiError ? failure.message : FALLBACK_ERROR}
        </Alert>
      )}
    </section>
  );
}

function History({ invoices }: { invoices: BillingInvoice[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function download(number: string) {
    setBusy(number);
    setProblem(null);
    try {
      await downloadFile(
        `v1/billing/invoices/${encodeURIComponent(number)}/pdf/`,
        undefined,
        `${number}.pdf`,
      );
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      aria-labelledby="history-heading"
      className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-6 sm:p-7"
    >
      <h2 id="history-heading" className="text-display-md text-ink">
        Billing history
      </h2>
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {invoices.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">No invoices yet.</p>
      ) : (
        <div className="relative -mx-3 overflow-x-auto">
          <table className="w-full min-w-[42rem] border-collapse text-left font-sans text-body-sm">
            <caption className="sr-only">Invoices from KenteEdu</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                {["Invoice", "Period", "Students", "Amount", "Paid on", "Status"].map((name) => (
                  <th key={name} scope="col" className="px-3 py-3 font-bold">
                    {name}
                  </th>
                ))}
                <th scope="col" className="px-3 py-3">
                  <span className="sr-only">Download</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.number} className="border-b border-line last:border-0">
                  <td className="px-3 py-4 whitespace-nowrap text-ink-soft">{invoice.number}</td>
                  <td className="px-3 py-4 text-ink-soft">{invoice.period || "Other charges"}</td>
                  <td className="px-3 py-4 text-ink-soft tabular-nums">
                    {invoice.students === null ? "—" : count(invoice.students)}
                  </td>
                  <td className="px-3 py-4 font-bold whitespace-nowrap text-ink tabular-nums">
                    {cedis(invoice.total)}
                  </td>
                  <td className="px-3 py-4 whitespace-nowrap text-ink-soft">
                    {invoice.paid_on ? dayMonthYear(invoice.paid_on) : "—"}
                  </td>
                  <td className="px-3 py-4">
                    <Badge tone={STATUS_TONE[invoice.status] ?? "neutral"}>
                      {invoice.status_label || invoice.status}
                    </Badge>
                    {invoice.status_detail && (
                      <span className="mt-1 block text-caption text-muted">
                        {invoice.status_detail}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-4 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Download ${invoice.number} (PDF)`}
                      loading={busy === invoice.number}
                      onClick={() => void download(invoice.number)}
                    >
                      <Download aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DetailsCard({ page, canEdit }: { page: BillingPage; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const details = page.billing_details;
  if (!details) return null;
  const network = page.payment?.networks.find((item) => item.code === details.momo_network)?.label;
  const method =
    details.method === "momo" && details.momo_number_display
      ? `${network ?? "Mobile Money"} Mobile Money · ${details.momo_number_display}`
      : details.method_label || "Not chosen yet";
  const rows = [
    {
      label: "Billing contact",
      value: [details.contact_name, details.contact_role].filter(Boolean).join(" · ") || "—",
    },
    { label: "Email", value: details.email || "—" },
    { label: "Phone", value: details.phone_display || "—" },
    { label: "Payment method", value: method },
    { label: "Tax ID (TIN)", value: details.tax_id || "—" },
  ];
  return (
    <section
      aria-labelledby="details-heading"
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6 sm:p-7"
    >
      <h2 id="details-heading" className="text-display-md text-ink">
        Billing details
      </h2>
      <dl className="grid gap-4 font-sans sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-body-sm text-muted">{row.label}</dt>
            <dd className="font-bold break-words text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      {page.sms && (
        <div className="flex flex-col gap-2 rounded-xl bg-surface-subtle p-4 font-sans">
          <p className="text-body-sm text-ink">
            <span className="font-bold">{`SMS this period: ${count(page.sms.used)} of ${count(page.sms.allowance)}`}</span>
            {` · ${count(page.sms.left)} left`}
          </p>
          <div
            role="progressbar"
            aria-label="SMS credits used"
            aria-valuemin={0}
            aria-valuemax={Math.max(page.sms.allowance, 1)}
            aria-valuenow={Math.min(page.sms.used, page.sms.allowance)}
            className="h-2 overflow-hidden rounded-full bg-surface-sunken"
          >
            <span
              className={cn(
                "block h-full rounded-full",
                page.sms.used >= page.sms.allowance ? "bg-danger" : "bg-success",
              )}
              style={{
                width: `${page.sms.allowance > 0 ? Math.min(100, (100 * page.sms.used) / page.sms.allowance) : 100}%`,
              }}
            />
          </div>
        </div>
      )}
      {canEdit && (
        <div>
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" /> Edit billing details
          </Button>
        </div>
      )}
      <BillingDetailsDialog
        open={editing}
        details={details}
        networks={page.payment?.networks ?? []}
        onOpenChange={setEditing}
      />
    </section>
  );
}

function SubscriptionBody() {
  const { can } = useSession();
  const params = useSearchParams();
  const billing = useBilling();
  const reference = params.get("checkout") ?? "";
  const canEdit = can("settings", "edit");

  if (billing.isPending) return <TabLoading />;
  if (billing.isError) {
    return <TabError message={billing.error.message} onRetry={() => void billing.refetch()} />;
  }
  const page = billing.data;
  if (!page.subscription) {
    return (
      <Alert tone="info" title="No subscription yet">
        The KenteEdu team sets up your school’s plan. Contact support if this looks wrong.
      </Alert>
    );
  }
  const nextPlan = page.subscription.next_plan?.code ?? null;
  return (
    <div className="flex flex-col gap-6">
      {reference && <CheckoutReturn reference={reference} />}
      <Hero page={page} canPay={canEdit} />
      <h2 className="text-display-md text-ink">Plans</h2>
      <div className="grid gap-5 md:grid-cols-2">
        {page.plans.map((plan) => (
          <PlanCard
            key={plan.code}
            plan={plan}
            nextPlan={nextPlan}
            canEdit={canEdit}
            renewsOn={page.subscription?.renews_on ?? null}
          />
        ))}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <History invoices={page.history} />
        <DetailsCard page={page} canEdit={canEdit} />
      </div>
      {page.footnote && (
        <p className="flex items-start gap-3 rounded-xl bg-info-soft px-4 py-3 font-sans text-body-sm text-info-ink">
          <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {page.footnote}
        </p>
      )}
    </div>
  );
}

/** Settings → Subscription & billing (09/07). */
export function SubscriptionPage() {
  return (
    <SettingsFrame tab="subscription">
      <SubscriptionBody />
    </SettingsFrame>
  );
}
