"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Send } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, count, toAmount } from "@/lib/format";

import { useFeeTerms, useGenerateInvoices, useInvoicePreview, type InvoicePreview } from "./api";
import { FeesFrame } from "./fees-frame";
import { TermPicker } from "./overview-page";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const STEPS = ["Choose", "Preview", "Send"];

function Steps({ at }: { at: number }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {STEPS.map((label, index) => {
        const current = index === at;
        const done = index < at;
        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-4 py-3 font-sans text-body font-bold",
              current
                ? "border-brand bg-brand text-on-dark"
                : done
                  ? "border-success-soft bg-success-soft text-ink"
                  : "border-line bg-surface-raised text-ink",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-8 items-center justify-center rounded-full text-body-sm",
                current
                  ? "bg-accent text-accent-foreground"
                  : done
                    ? "bg-success text-white"
                    : "bg-surface-sunken text-ink-soft",
              )}
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            {label}
            {done && <span className="sr-only">(done)</span>}
          </li>
        );
      })}
    </ol>
  );
}

function totalsOf(preview: InvoicePreview) {
  const discounts = preview.groups.reduce((sum, group) => sum + toAmount(group.discounts), 0);
  const withDiscount = preview.groups.reduce((sum, group) => sum + group.with_discount, 0);
  const carried = preview.groups.reduce((sum, group) => sum + group.carried, 0);
  return { discounts, withDiscount, carried };
}

function Generate() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const terms = useFeeTerms();
  const term = params.get("term") ?? "";
  const [running, setRunning] = useState<{ expected: number; sending: boolean } | null>(null);
  const preview = useInvoicePreview(term, running !== null);
  const generate = useGenerateInvoices();
  const [carry, setCarry] = useState(true);
  const [send, setSend] = useState(true);
  const data = preview.data;
  const termName =
    data?.term.name ?? terms.data?.results.find((item) => item.id === term)?.name ?? "";
  const totals = data ? totalsOf(data) : null;
  const left = data?.students ?? 0;
  const done = running !== null && data !== undefined && left === 0;
  const at = running ? 2 : data ? 1 : 0;

  function start(sending: boolean) {
    if (!data) return;
    generate.mutate(
      { term: term || undefined, carry_balances: carry, send: sending },
      { onSuccess: () => setRunning({ expected: data.students, sending }) },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Steps at={at} />
      <TermPicker
        id="generate-term"
        value={term}
        onChange={(next) => {
          setRunning(null);
          router.replace(`${pathname}?term=${next}`, { scroll: false });
        }}
      />
      {preview.isPending ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : preview.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t work out the invoices">
          {preview.error.message}
        </Alert>
      ) : running ? (
        <section aria-labelledby="run-heading" className={card}>
          <h2 id="run-heading" className="font-display text-title text-ink">
            {done ? `${termName} invoices are made` : `Making ${termName} invoices…`}
          </h2>
          <p role="status" className="mt-2 font-sans text-body text-ink-soft">
            {done
              ? `${count(running.expected)} ${running.expected === 1 ? "invoice" : "invoices"} made${running.sending ? ", and guardians are being told" : ""}.`
              : `${count(Math.max(0, running.expected - left))} of ${count(running.expected)} done. This page checks every few seconds.`}
          </p>
          {!done && (
            <p className="mt-2 font-sans text-body-sm text-muted">
              They’re made in the background, so you can leave this page; they’ll be in the invoices
              list.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild>
              <Link href={`/fees/invoices${term ? `?term=${term}` : ""}`}>Open the invoices</Link>
            </Button>
          </div>
        </section>
      ) : data ? (
        data.groups.length === 0 ? (
          <Alert tone="info" title={`No active fee structure for ${termName}`}>
            <span className="flex flex-col items-start gap-2">
              Invoices are made from the term’s active fee structures.
              <Link
                href={`/fees/structures${term ? `?term=${term}` : ""}`}
                className="font-bold underline"
              >
                Fee structures
              </Link>
            </span>
          </Alert>
        ) : (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
            <section aria-labelledby="preview-heading" className={card}>
              <h2 id="preview-heading" className="font-display text-title text-ink">
                {`Preview · ${count(data.students)} ${data.students === 1 ? "invoice" : "invoices"}`}
              </h2>
              <div className="relative -mx-3 mt-4 overflow-x-auto">
                <table className="w-full min-w-[40rem] border-collapse text-left font-sans">
                  <caption className="sr-only">Invoices by fee structure</caption>
                  <thead>
                    <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                      <th scope="col" className="px-3 py-3 font-bold">
                        Fee structure
                      </th>
                      <th scope="col" className="px-3 py-3 font-bold">
                        Levels
                      </th>
                      <th scope="col" className="px-3 py-3 text-right font-bold">
                        Students
                      </th>
                      <th scope="col" className="px-3 py-3 text-right font-bold">
                        Per student
                      </th>
                      <th scope="col" className="px-3 py-3 text-right font-bold">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.groups.map((group) => (
                      <tr key={group.structure.id} className="border-b border-line last:border-0">
                        <th scope="row" className="px-3 py-3 text-body-sm font-bold text-ink">
                          {group.structure.name}
                        </th>
                        <td className="px-3 py-3 text-body-sm text-ink-soft">
                          {group.levels.join(", ")}
                        </td>
                        <td className="px-3 py-3 text-right text-body-sm text-ink tabular-nums">
                          {count(group.students)}
                        </td>
                        <td className="px-3 py-3 text-right text-body-sm text-ink tabular-nums">
                          {cedis(group.per_student)}
                        </td>
                        <td className="px-3 py-3 text-right text-body-sm font-bold text-ink tabular-nums">
                          {cedis(group.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totals && totals.withDiscount > 0 && (
                <Alert tone="info" className="mt-4">
                  {`Discounts applied: ${count(totals.withDiscount)} ${totals.withDiscount === 1 ? "student gets" : "students get"} a discount, taking ${cedis(totals.discounts)} off the total.`}
                </Alert>
              )}
              {data.already_invoiced > 0 && (
                <p className="mt-4 font-sans text-body-sm text-ink-soft">
                  {`${count(data.already_invoiced)} ${data.already_invoiced === 1 ? "student already has" : "students already have"} an invoice for ${termName}; they’re left out.`}
                </p>
              )}
            </section>
            <section aria-labelledby="summary-heading" className={cn(card, "flex flex-col gap-4")}>
              <h2 id="summary-heading" className="font-display text-title text-ink">
                Summary
              </h2>
              <dl className="grid grid-cols-2 gap-4 font-sans">
                <div>
                  <dt className="text-caption text-muted">Invoices</dt>
                  <dd className="text-body font-bold text-ink">{count(data.students)}</dd>
                </div>
                <div>
                  <dt className="text-caption text-muted">Total billed</dt>
                  <dd className="text-body font-bold text-ink">{cedis(data.total)}</dd>
                </div>
                <div>
                  <dt className="text-caption text-muted">Balance carried over</dt>
                  <dd className="text-body font-bold text-ink">{`${count(totals?.carried ?? 0)} students`}</dd>
                </div>
              </dl>
              <Checkbox
                checked={carry}
                onChange={(event) => setCarry(event.target.checked)}
                label="Carry over unpaid balances from earlier terms"
                description="Each student’s old balance becomes a line on the new invoice."
              />
              <Checkbox
                checked={send}
                onChange={(event) => setSend(event.target.checked)}
                label="Tell guardians their invoice is ready"
                description="By SMS, and by email or in the app where they’ve chosen those."
              />
              {generate.isError && (
                <Alert tone="danger" role="alert">
                  {generate.error.message || FALLBACK_ERROR}
                </Alert>
              )}
              {data.students === 0 ? (
                <p className="font-sans text-body-sm text-muted">
                  Everyone who can be billed already has an invoice.
                </p>
              ) : (
                <>
                  <Button
                    loading={generate.isPending}
                    loadingText="Starting…"
                    onClick={() => start(send)}
                  >
                    <Send aria-hidden="true" />{" "}
                    {send
                      ? `Generate & send ${count(data.students)} invoices`
                      : `Generate ${count(data.students)} invoices`}
                  </Button>
                  {send && (
                    <Button
                      variant="ghost"
                      disabled={generate.isPending}
                      onClick={() => start(false)}
                    >
                      Generate without sending
                    </Button>
                  )}
                </>
              )}
            </section>
          </div>
        )
      ) : null}
    </div>
  );
}

/** Generate term invoices (08/12): Choose → Preview → Send. The API makes them in the background. */
export function GeneratePage() {
  return (
    <FeesFrame
      tab={null}
      eyebrow="Operations / Fees & payments / Generate"
      title="Generate term invoices"
      description="Make every student’s invoice for a term in one go."
    >
      <Generate />
    </FeesFrame>
  );
}
