"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { Check, Download, Printer, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/features/auth/session";
import { useSchoolBrand } from "@/features/school/api";
import { SchoolMark } from "@/features/school/school-mark";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";
import { cedis, longDate, toAmount } from "@/lib/format";

import { useInvoice, useInvoices, useRecordPayment, type Invoice, type Payment } from "./api";
import {
  balanceAfter,
  METHODS,
  needsReference,
  NETWORKS,
  paymentBody,
  paymentValuesFrom,
  validatePayment,
  type PaymentErrors,
  type PaymentValues,
} from "./fees";
import { FeesFrame } from "./fees-frame";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const PDF = "application/pdf, application/json";
const FIELDS = [
  "amount",
  "method",
  "network",
  "reference",
  "payer_phone",
  "paid_on",
  "note",
] as const;
const isoToday = () => new Date().toISOString().slice(0, 10);

function useSettled(value: string, delay = 350): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function FindInvoice({ onPick }: { onPick: (id: string) => void }) {
  const [typed, setTyped] = useState("");
  const q = useSettled(typed.trim());
  const found = useInvoices({ q, status: "owing" }, q.length >= 2);
  const rows = found.data?.results ?? [];
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <label htmlFor="pay-find" className="sr-only">
          Find the student or invoice
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
        />
        <Input
          id="pay-find"
          type="search"
          className="ps-11"
          autoComplete="off"
          placeholder="Student name, admission number or invoice number"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </div>
      {q.length < 2 ? (
        <p className="font-sans text-body-sm text-muted">
          Type at least two letters to find an invoice that’s still owing.
        </p>
      ) : found.isPending ? (
        <Skeleton className="h-24 rounded-xl" />
      ) : found.isError ? (
        <Alert tone="danger" role="alert">
          {found.error.message}
        </Alert>
      ) : rows.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">No invoice that’s still owing matches.</p>
      ) : (
        <ul className="flex flex-col rounded-xl border border-line">
          {rows.slice(0, 8).map((row) => (
            <li key={row.id} className="border-b border-line last:border-0">
              <button
                type="button"
                className="hover-tint flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left font-sans"
                onClick={() => onPick(row.id)}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body font-bold text-ink">{row.student.full_name}</span>
                  <span className="text-body-sm text-ink-soft">
                    {[
                      row.student.admission_number,
                      row.class_name,
                      `${row.number} · ${row.term.name}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="text-body-sm font-bold text-ink">{`Owes ${cedis(row.balance)}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Receipt({
  invoice,
  values,
  payment,
}: {
  invoice: Invoice;
  values: PaymentValues;
  payment: Payment | null;
}) {
  const brand = useSchoolBrand();
  const { account } = useSession();
  const method = METHODS.find((item) => item.value === values.method)?.label ?? "";
  const network =
    values.method === "momo"
      ? (NETWORKS.find((item) => item.value === values.network)?.label ?? "")
      : "";
  const amount = payment?.amount ?? values.amount;
  const rows: [string, string][] = [
    ["Receipt no.", payment?.receipt_number ?? "Given when saved"],
    ["Date", values.paid_on ? longDate(values.paid_on) : "—"],
    ["Student", [invoice.student.full_name, invoice.class_name].filter(Boolean).join(" · ")],
    ["Invoice", invoice.number],
    ["Method", [network, method].filter(Boolean).join(" ")],
    ["Reference", values.reference.trim() || "—"],
    ["Received by", payment?.received_by || account.full_name],
    // Once saved, the invoice on screen already has the payment in it.
    ["Balance now", cedis(payment ? invoice.balance : balanceAfter(invoice.balance, amount))],
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised font-sans">
      <KenteStripe size="sm" />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <SchoolMark
            name={brand.data?.name ?? ""}
            initial={brand.data?.initial}
            logoUrl={brand.data?.logo_url}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body font-bold text-ink">
              {brand.data?.name ?? "School"}
            </span>
            <span className="text-caption text-muted">Official receipt</span>
          </div>
          {payment && <Badge tone="success">Paid</Badge>}
        </div>
        <div className="border-y border-dashed border-line py-4 text-center">
          <p className="text-body-sm text-ink-soft">Amount received</p>
          <p className="font-display text-display-md text-ink">{cedis(amount || "0")}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-caption text-muted">{label}</dt>
              <dd className="text-body-sm font-bold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function PaymentForm({ invoice, onChange }: { invoice: Invoice; onChange: () => void }) {
  const router = useRouter();
  const record = useRecordPayment();
  const today = isoToday();
  const [values, setValues] = useState<PaymentValues>(() => paymentValuesFrom(invoice, today));
  const [errors, setErrors] = useState<PaymentErrors>({});
  const [saved, setSaved] = useState<Payment | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const set = (next: Partial<PaymentValues>) => setValues((current) => ({ ...current, ...next }));
  const path = saved ? `v1/fees/payments/${saved.id}/receipt/` : "";

  function submit() {
    const found = validatePayment(values, invoice, today, invoice.allow_part_payments);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    record.mutate(paymentBody(values, invoice.id), {
      onSuccess: (result) => setSaved(result.payment),
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return setProblem(FALLBACK_ERROR);
        const fields: PaymentErrors = {};
        for (const key of FIELDS) {
          const message = failure.fieldErrors[key]?.[0];
          if (message) fields[key] = message;
        }
        setErrors(fields);
        if (Object.keys(fields).length === 0) setProblem(failure.message || FALLBACK_ERROR);
      },
    });
  }

  async function file(kind: "download" | "print") {
    if (!saved) return;
    setProblem(null);
    try {
      if (kind === "print") await openFile(path, undefined, PDF);
      else await downloadFile(path, undefined, `${saved.receipt_number}.pdf`, PDF);
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex flex-col gap-6">
        <section aria-labelledby="who-heading" className={card}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="who-heading" className="me-auto font-display text-title text-ink">
              Who is paying
            </h2>
            {!saved && (
              <Button variant="ghost" size="sm" onClick={onChange}>
                Choose another invoice
              </Button>
            )}
          </div>
          <p className="mt-2 font-sans text-body font-bold text-ink">
            {[invoice.student.full_name, invoice.student.admission_number, invoice.class_name]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-4 rounded-xl bg-surface-subtle p-4 font-sans sm:grid-cols-4">
            {[
              ["Invoice", `${invoice.number} · ${invoice.term.name}`],
              ["Total", cedis(invoice.total)],
              ["Paid so far", cedis(invoice.paid)],
              ["Balance", cedis(invoice.balance)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-caption text-muted">{label}</dt>
                <dd className="text-body-sm font-bold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          {!invoice.allow_part_payments && (
            <p className="mt-3 font-sans text-caption text-muted">
              This fee structure takes the full balance in one payment.
            </p>
          )}
        </section>

        {saved ? (
          <section aria-labelledby="done-heading" className={card}>
            <h2 id="done-heading" className="font-display text-title text-ink">
              {`Payment saved · ${saved.receipt_number}`}
            </h2>
            <p className="mt-2 font-sans text-body-sm text-ink-soft">
              {values.send_receipt
                ? "The receipt is on its way to the primary guardian."
                : "No receipt was sent. You can send it from the payment later."}
            </p>
            {problem && (
              <Alert tone="danger" role="alert" className="mt-3">
                {problem}
              </Alert>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void file("download")}>
                <Download aria-hidden="true" /> Download PDF
              </Button>
              <Button variant="outline" onClick={() => void file("print")}>
                <Printer aria-hidden="true" /> Print
              </Button>
              <Button asChild variant="outline">
                <Link href={`/fees/invoices/${invoice.id}`}>Open the invoice</Link>
              </Button>
              <Button onClick={() => router.replace("/fees/payments/new")}>
                Record another payment
              </Button>
            </div>
          </section>
        ) : toAmount(invoice.balance) <= 0 || ["cancelled", "carried"].includes(invoice.status) ? (
          <Alert tone="info" title="Nothing to pay on this invoice">
            {invoice.status === "carried"
              ? "Its balance was carried forward to a later invoice."
              : invoice.status === "cancelled"
                ? "This invoice is cancelled."
                : "It’s paid in full."}
          </Alert>
        ) : (
          <>
            {problem && (
              <Alert tone="danger" role="alert">
                {problem}
              </Alert>
            )}
            <section aria-labelledby="details-heading" className={card}>
              <h2 id="details-heading" className="font-display text-title text-ink">
                Payment details
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field id="pay-amount" label="Amount (GH₵)" required error={errors.amount}>
                  {(props) => (
                    <Input
                      {...props}
                      inputMode="decimal"
                      value={values.amount}
                      onChange={(event) => set({ amount: event.target.value })}
                    />
                  )}
                </Field>
                <Field id="pay-date" label="Payment date" required error={errors.paid_on}>
                  {(props) => (
                    <Input
                      {...props}
                      type="date"
                      max={today}
                      value={values.paid_on}
                      onChange={(event) => set({ paid_on: event.target.value })}
                    />
                  )}
                </Field>
                <FieldSet legend="Payment method" required className="md:col-span-2">
                  {/* Pills sized to their words, wrapping to a new line when the form is
                      narrow, instead of five equal columns that squeeze "Mobile Money". */}
                  <div className="flex flex-wrap gap-2.5">
                    {METHODS.map((method) => (
                      <label
                        key={method.value}
                        className={cn(
                          "inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-4 font-sans text-body font-bold whitespace-nowrap text-ink",
                          values.method === method.value
                            ? "border-brand bg-success-soft/40 ring-1 ring-brand"
                            : "border-field hover:border-ink-soft",
                        )}
                      >
                        <input
                          type="radio"
                          name="pay-method"
                          className="size-5 shrink-0 accent-success"
                          checked={values.method === method.value}
                          onChange={() => set({ method: method.value })}
                        />
                        {method.label}
                      </label>
                    ))}
                  </div>
                </FieldSet>
                {values.method === "momo" && (
                  <Field id="pay-network" label="Network" required error={errors.network}>
                    {(props) => (
                      <NativeSelect
                        {...props}
                        value={values.network}
                        onChange={(event) => set({ network: event.target.value })}
                      >
                        {NETWORKS.map((network) => (
                          <option key={network.value} value={network.value}>
                            {network.label}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                )}
                <Field
                  id="pay-reference"
                  label={values.method === "cheque" ? "Cheque number" : "Transaction reference"}
                  required={needsReference(values.method)}
                  optional={!needsReference(values.method)}
                  error={errors.reference}
                >
                  {(props) => (
                    <Input
                      {...props}
                      maxLength={60}
                      value={values.reference}
                      onChange={(event) => set({ reference: event.target.value })}
                    />
                  )}
                </Field>
                <Field id="pay-phone" label="Payer phone" optional error={errors.payer_phone}>
                  {(props) => (
                    <Input
                      {...props}
                      type="tel"
                      maxLength={16}
                      value={values.payer_phone}
                      onChange={(event) => set({ payer_phone: event.target.value })}
                    />
                  )}
                </Field>
                <Field
                  id="pay-note"
                  label="Note"
                  optional
                  error={errors.note}
                  className="md:col-span-2"
                >
                  {(props) => (
                    <Textarea
                      {...props}
                      rows={2}
                      maxLength={300}
                      placeholder="Optional note on the receipt"
                      value={values.note}
                      onChange={(event) => set({ note: event.target.value })}
                    />
                  )}
                </Field>
              </div>
            </section>
            <section aria-labelledby="receipt-heading" className={card}>
              <h2 id="receipt-heading" className="font-display text-title text-ink">
                Receipt
              </h2>
              <div className="mt-3">
                <Checkbox
                  checked={values.send_receipt}
                  onChange={(event) => set({ send_receipt: event.target.checked })}
                  label="Send the receipt to the primary guardian"
                  description="By SMS, and by email or in the app where they’ve chosen those."
                />
              </div>
            </section>
            <div className="flex flex-wrap justify-end gap-2">
              <Button asChild variant="ghost">
                <Link href="/fees/payments">Cancel</Link>
              </Button>
              <Button loading={record.isPending} loadingText="Saving…" onClick={submit}>
                <Check aria-hidden="true" /> Save payment
              </Button>
            </div>
          </>
        )}
      </div>
      <div className="flex flex-col gap-2 xl:sticky xl:top-6">
        <p className="font-sans text-micro font-bold tracking-[0.08em] text-muted uppercase">
          Receipt preview
        </p>
        <Receipt invoice={invoice} values={values} payment={saved} />
      </div>
    </div>
  );
}

function RecordPayment() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const invoiceId = params.get("invoice") ?? "";
  const invoice = useInvoice(invoiceId);
  const pick = (id: string) =>
    router.replace(id ? `${pathname}?invoice=${id}` : pathname, { scroll: false });

  if (!invoiceId) {
    return (
      <section aria-labelledby="find-heading" className={card}>
        <h2 id="find-heading" className="mb-4 font-display text-title text-ink">
          Who is paying
        </h2>
        <FindInvoice onPick={pick} />
      </section>
    );
  }
  if (invoice.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (invoice.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t open this invoice">
        {invoice.error.message}
      </Alert>
    );
  }
  return <PaymentForm key={invoice.data.id} invoice={invoice.data} onChange={() => pick("")} />;
}

/** Record a payment (08/02). The invoice is chosen first; the receipt is the API's. */
export function RecordPaymentPage() {
  return (
    <FeesFrame
      tab={null}
      eyebrow="Operations / Fees & payments / Record payment"
      title="Record a payment"
      description="Payments update the invoice and can send the receipt straight away."
    >
      <RecordPayment />
    </FeesFrame>
  );
}
