"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { TabError, TabLoading } from "@/features/settings/settings-shell";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, count, dayMonth, toAmount } from "@/lib/format";
import { checkoutUrl } from "@/lib/safe-url";

import {
  useBilling,
  useCheckout,
  useQuote,
  type BillingPage,
  type CheckoutResult,
  type Quote,
} from "./api";
import {
  parseStudents,
  payLabel,
  paymentProblems,
  planEstimate,
  startingMethod,
  startingPlan,
  studentsProblem,
  type Method,
  type PaymentErrors,
} from "./renew-form";

const STUDENTS_DELAY_MS = 500;

function Card({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6 sm:p-8"
    >
      <h2 id={id} className="text-display-md text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** "12 Jan 2027 – 23 Jul 2027". */
function periodRange(quote: Quote): string {
  const { starts_on: starts, ends_on: ends } = quote.period;
  return `${dayMonth(starts)} ${starts.slice(0, 4)} – ${dayMonth(ends)} ${ends.slice(0, 4)}`;
}

function Summary({
  quote,
  loading,
  problem,
  footer,
}: {
  quote: Quote | undefined;
  loading: boolean;
  problem: string | null;
  footer: ReactNode;
}) {
  return (
    <section
      aria-labelledby="summary-heading"
      aria-busy={loading}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6 sm:p-8 lg:sticky lg:top-6"
    >
      <h2 id="summary-heading" className="text-display-md text-ink">
        Order summary
      </h2>
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {!quote ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : (
        <div className={cn("flex flex-col gap-5", loading && "opacity-60")}>
          <dl className="grid grid-cols-2 gap-4 font-sans">
            <div>
              <dt className="text-body-sm text-muted">Plan</dt>
              <dd className="font-bold text-ink">{quote.plan.label}</dd>
            </div>
            <div>
              <dt className="text-body-sm text-muted">Period</dt>
              <dd className="font-bold text-ink">
                {periodRange(quote)}
                {quote.period.label && (
                  <span className="block text-body-sm font-normal text-ink-soft">
                    {quote.period.label}
                    {quote.period.estimated ? " (dates estimated)" : ""}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-body-sm text-muted">Students</dt>
              <dd className="font-bold text-ink tabular-nums">{count(quote.students)}</dd>
            </div>
            <div>
              <dt className="text-body-sm text-muted">Price</dt>
              <dd className="font-bold text-ink">{`${cedis(quote.plan.price_per_student)} ${quote.plan.unit.replace("per ", "/ ")}`}</dd>
            </div>
          </dl>
          <dl className="flex flex-col gap-2 border-t border-line pt-4 font-sans text-body-sm">
            {quote.lines.map((line) => (
              <div key={`${line.kind}-${line.description}`} className="flex justify-between gap-4">
                <dt className="text-ink-soft">{line.description}</dt>
                <dd className="text-ink tabular-nums">{cedis(line.amount)}</dd>
              </div>
            ))}
            {toAmount(quote.tax) > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">VAT & levies</dt>
                <dd className="text-ink tabular-nums">{cedis(quote.tax)}</dd>
              </div>
            )}
            {toAmount(quote.credit) > 0 && (
              <div className="flex justify-between gap-4 text-success">
                <dt>Credit for what you’ve paid</dt>
                <dd className="tabular-nums">{`− ${cedis(quote.credit)}`}</dd>
              </div>
            )}
            {toAmount(quote.paid) > 0 && (
              <div className="flex justify-between gap-4 text-success">
                <dt>Already paid</dt>
                <dd className="tabular-nums">{`− ${cedis(quote.paid)}`}</dd>
              </div>
            )}
            {quote.tax_note && <p className="text-caption text-muted">{quote.tax_note}</p>}
          </dl>
          <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
            <p className="font-sans text-body font-bold text-ink">Total due</p>
            <p className="font-display text-display-xl text-ink tabular-nums">
              {cedis(quote.balance)}
            </p>
          </div>
          {quote.note && (
            <p className="flex items-start gap-2 rounded-xl bg-success-soft px-4 py-3 font-sans text-body-sm text-success-ink">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {quote.note}
            </p>
          )}
          {quote.paying_late && (
            <p className="font-sans text-body-sm text-muted">
              This pays for the period you’re in now, so a new plan starts straight away.
            </p>
          )}
        </div>
      )}
      {footer}
    </section>
  );
}

/** After choosing bank transfer (or when a credit already covers it). */
function Done({ result }: { result: CheckoutResult }) {
  return (
    <div className="flex flex-col gap-5">
      <Alert
        tone="success"
        role="status"
        title={result.message || `Invoice ${result.invoice} is ready.`}
      >
        {toAmount(result.amount) > 0
          ? `Pay ${cedis(result.amount)} by bank transfer, quoting ${result.invoice}. Full access stays on while it’s within its due date.`
          : "Nothing more to pay."}
      </Alert>
      {result.bank_details && (
        <section
          aria-labelledby="bank-heading"
          className="rounded-2xl border border-line bg-surface-raised p-6 sm:p-8"
        >
          <h2 id="bank-heading" className="mb-3 text-display-md text-ink">
            Bank details
          </h2>
          <p className="font-sans text-body whitespace-pre-line text-ink">{result.bank_details}</p>
        </section>
      )}
      <div>
        <Button asChild variant="outline">
          <Link href="/settings/subscription">Back to subscription</Link>
        </Button>
      </div>
    </div>
  );
}

function RenewForm({ page }: { page: BillingPage }) {
  const params = useSearchParams();
  const checkout = useCheckout();
  const online = page.payment?.online ?? false;
  const details = page.billing_details;
  const renewsOn = page.subscription?.next_plan?.code ?? page.subscription?.plan.code ?? "";

  const [plan, setPlan] = useState(() => startingPlan(params.get("plan"), page.plans, renewsOn));
  const [studentsText, setStudentsText] = useState("");
  const [students, setStudents] = useState<number | null>(null);
  const [method, setMethod] = useState<Method>(() => startingMethod(details?.method ?? "", online));
  const [network, setNetwork] = useState(details?.momo_network ?? "");
  const [phone, setPhone] = useState(details?.momo_number_display ?? "");
  const [errors, setErrors] = useState<PaymentErrors & { students?: string }>({});

  const quote = useQuote(plan, students);
  const counted = quote.data?.students_counted ?? 0;

  // The first quote fills in the count; after that, typing asks again once it settles.
  if (quote.data && studentsText === "" && students === null) {
    setStudentsText(String(quote.data.students));
  }
  useEffect(() => {
    const typed = parseStudents(studentsText);
    if (typed === null || typed === (students ?? quote.data?.students)) return;
    const timer = window.setTimeout(() => {
      if (!studentsProblem(studentsText, counted)) setStudents(typed);
    }, STUDENTS_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [studentsText, students, counted, quote.data?.students]);

  const studentsError =
    errors.students ?? (quote.data && studentsText ? studentsProblem(studentsText, counted) : null);
  const quoteProblem =
    quote.error instanceof ApiError
      ? (quote.error.fieldErrors.students?.[0] ?? quote.error.message)
      : quote.error
        ? FALLBACK_ERROR
        : null;

  if (checkout.isSuccess && !checkout.data.checkout) return <Done result={checkout.data} />;

  const redirecting = checkout.isSuccess && Boolean(checkout.data.checkout);
  const balance = toAmount(quote.data?.balance);
  const ready = Boolean(quote.data) && !quote.isFetching && !studentsError;

  function pay() {
    const typed = parseStudents(studentsText);
    const found: typeof errors = { ...paymentProblems({ method, network, phone }, online) };
    const problem = studentsProblem(studentsText, counted);
    if (problem) found.students = problem;
    setErrors(found);
    if (Object.keys(found).length > 0 || typed === null) return;
    checkout.mutate(
      {
        plan,
        students: typed,
        method,
        network: method === "momo" ? network : "",
        phone: method === "momo" ? phone : "",
      },
      {
        onSuccess: (result) => {
          // Paystack's own page takes the Mobile Money approval or the card.
          // Only Paystack (or this app, for the local stand-in) is ever followed.
          if (result.checkout?.authorization_url) {
            const target = checkoutUrl(result.checkout.authorization_url, window.location.origin);
            if (target) window.location.assign(target);
            else setErrors({ method: "We couldn’t open the payment page. Please try again." });
          }
        },
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: typeof errors = {};
          for (const field of ["students", "method", "network", "phone"] as const) {
            const message = failure.fieldErrors[field]?.[0];
            if (message) fields[field] = message;
          }
          setErrors(fields);
        },
      },
    );
  }

  const payFailure =
    checkout.isError && Object.keys(errors).length === 0
      ? checkout.error instanceof ApiError
        ? checkout.error.message || FALLBACK_ERROR
        : FALLBACK_ERROR
      : null;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <Card id="choose-plan-heading" title="Plan">
          <FieldSet legend="Choose a plan" className="[&>legend]:sr-only">
            <div className="grid gap-4 md:grid-cols-2">
              {page.plans.map((option) => {
                const estimate = planEstimate(
                  option.price_per_student,
                  quote.data?.students ?? counted,
                );
                const who = quote.data
                  ? `${count(quote.data.students)} × ${cedis(option.price_per_student)}`
                  : "";
                const reach = option.per === "year" ? "Full academic year" : "Next term only";
                const id = `plan-option-${option.code}`;
                return (
                  <div
                    key={option.code}
                    className={cn(
                      "relative flex items-start gap-3 rounded-2xl border border-field bg-surface-raised p-5",
                      "has-[:checked]:border-2 has-[:checked]:border-success",
                      "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
                    )}
                  >
                    <input
                      id={id}
                      type="radio"
                      name="plan"
                      value={option.code}
                      checked={plan === option.code}
                      aria-describedby={`${id}-about`}
                      onChange={() => {
                        setPlan(option.code);
                        checkout.reset();
                      }}
                      className="mt-1 size-5 shrink-0 cursor-pointer accent-success focus-visible:outline-none"
                    />
                    <div className="flex min-w-0 flex-col gap-1 font-sans">
                      <label
                        htmlFor={id}
                        className="cursor-pointer text-body font-bold text-ink after:absolute after:inset-0"
                      >
                        {option.label}
                      </label>
                      <p id={`${id}-about`} className="flex flex-col gap-1">
                        <span className="font-display text-display-md text-ink tabular-nums">
                          {quote.data ? cedis(estimate) : cedis(option.price_per_student)}
                        </span>
                        <span className="text-body-sm text-muted">
                          {[
                            reach,
                            who,
                            option.saving_percent > 0 ? `save ${option.saving_percent}%` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </FieldSet>
        </Card>

        <Card id="details-heading" title="Details">
          <div className="grid gap-5 md:grid-cols-2">
            <Field
              label="Students to bill"
              error={studentsError ?? undefined}
              hint={
                quote.data
                  ? `${count(counted)} active students today; bill at least that many`
                  : "Counted from active enrolments today"
              }
            >
              {(control) => (
                <Input
                  {...control}
                  inputMode="numeric"
                  autoComplete="off"
                  value={studentsText}
                  onChange={(event) => {
                    setErrors((current) => ({ ...current, students: undefined }));
                    setStudentsText(event.target.value);
                  }}
                />
              )}
            </Field>
            <Field
              label="Start of new period"
              hint={
                quote.data?.paying_late ? "The period you’re in now" : "Set by your school calendar"
              }
            >
              {(control) => (
                <Input
                  {...control}
                  readOnly
                  value={
                    quote.data
                      ? `${dayMonth(quote.data.period.starts_on)} ${quote.data.period.starts_on.slice(0, 4)}`
                      : ""
                  }
                />
              )}
            </Field>
          </div>
        </Card>

        <Card id="method-heading" title="Payment method">
          {!online && (
            <Alert tone="info">
              Online payment isn’t available right now, so the invoice is emailed with the bank
              details.
            </Alert>
          )}
          <FieldSet legend="How to pay" error={errors.method} className="[&>legend]:sr-only">
            <div className="grid gap-3 sm:grid-cols-3">
              {(page.payment?.methods ?? []).map((option) => (
                <label
                  key={option.code}
                  className={cn(
                    "flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border border-field bg-surface-raised px-4 py-3 font-sans text-body-sm font-bold text-ink",
                    "has-[:checked]:border-2 has-[:checked]:border-success",
                    "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
                    "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55",
                  )}
                >
                  <input
                    type="radio"
                    name="method"
                    value={option.code}
                    checked={method === option.code}
                    disabled={option.code !== "bank" && !online}
                    onChange={() => setMethod(option.code as Method)}
                    className="size-5 shrink-0 cursor-pointer accent-success focus-visible:outline-none"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </FieldSet>
          {method === "momo" && (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Network" error={errors.network}>
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={network}
                    onChange={(event) => setNetwork(event.target.value)}
                  >
                    <option value="">Choose…</option>
                    {(page.payment?.networks ?? []).map((option) => (
                      <option key={option.code} value={option.code}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Mobile Money number" error={errors.phone}>
                {(control) => (
                  <Input
                    {...control}
                    type="tel"
                    autoComplete="tel-national"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                )}
              </Field>
            </div>
          )}
          {method === "card" && (
            <p className="font-sans text-body-sm text-muted">
              You’ll enter the card on Paystack’s secure page. KenteEdu never sees the card number.
            </p>
          )}
          {method === "momo" && (
            <p className="font-sans text-body-sm text-muted">
              Paystack’s secure page sends the approval prompt to this number.
            </p>
          )}
        </Card>
      </div>

      <Summary
        quote={quote.data}
        loading={quote.isFetching}
        problem={quoteProblem}
        footer={
          <>
            {payFailure && (
              <Alert tone="danger" role="alert">
                {payFailure}
              </Alert>
            )}
            <Button
              size="lg"
              className="w-full"
              disabled={!ready}
              loading={checkout.isPending || redirecting}
              loadingText={redirecting ? "Opening Paystack…" : "Working…"}
              onClick={pay}
            >
              {payLabel(method, balance, cedis(balance))}
            </Button>
          </>
        }
      />
    </div>
  );
}

function RenewBody() {
  const billing = useBilling();
  if (billing.isPending) return <TabLoading />;
  if (billing.isError) {
    return <TabError message={billing.error.message} onRetry={() => void billing.refetch()} />;
  }
  if (!billing.data.subscription || billing.data.plans.length === 0) {
    return (
      <Alert tone="info" title="Nothing to renew yet">
        The KenteEdu team sets up your school’s plan. Contact support if this looks wrong.
      </Alert>
    );
  }
  return <RenewForm page={billing.data} />;
}

/** Renew or change plan (09/08). Works in read-only mode too, so a school can always renew. */
export function RenewPage() {
  const { account } = useSession();
  return (
    <>
      <PageHeader
        eyebrow={
          <span>
            <Link href="/settings/subscription" className="underline-offset-2 hover:underline">
              Settings / Subscription
            </Link>{" "}
            / Renew
          </span>
        }
        title="Renew or change plan"
        description={`Choose how ${account.school.name} pays for KenteEdu.`}
      />
      <RequiresAccess module="settings" action="edit">
        <RenewBody />
      </RequiresAccess>
    </>
  );
}
