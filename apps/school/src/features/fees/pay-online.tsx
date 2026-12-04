"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { RadioCard } from "@repo/ui/radio-card";
import { Skeleton } from "@repo/ui/skeleton";
import { CreditCard, Lock, Smartphone } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, clock, longDate, toAmount } from "@/lib/format";
import { checkoutUrl } from "@/lib/safe-url";

import { useStartPayment, usePayOptions, useVerifyPayment, type PayOptions } from "./online-api";
import { amountProblem, amountToSend, checkoutText, chosenAmount, defaultChoice } from "./online";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const fieldError = (failure: unknown, name: string) =>
  failure instanceof ApiError ? failure.fieldErrors?.[name]?.[0] : undefined;

function PayForm({ invoiceId, options }: { invoiceId: string; options: PayOptions }) {
  const start = useStartPayment(invoiceId);
  const [choice, setChoice] = useState(() => defaultChoice(options));
  const [other, setOther] = useState("");
  const [method, setMethod] = useState(options.methods[0]?.key ?? "momo");
  const [problem, setProblem] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const amount = chosenAmount(options, choice, other);
  const valid = amountProblem(options, amount) === null;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const wrong = amountProblem(options, amount);
        setProblem(wrong);
        if (wrong) return;
        start.mutate(
          { amount: amountToSend(amount), method },
          {
            onSuccess: (started) => {
              // Paystack's own page: card details and Mobile Money approval never touch us.
              // Only Paystack (or this app, for the local stand-in) is ever followed.
              const target = checkoutUrl(started.authorization_url, window.location.origin);
              if (!target) {
                setProblem("We couldn’t open the payment page. Please try again.");
                return;
              }
              setLeaving(true);
              window.location.assign(target);
            },
          },
        );
      }}
    >
      {start.isError && !fieldError(start.error, "amount") && (
        <Alert tone="danger" role="alert">
          {message(start.error)}
        </Alert>
      )}
      <FieldSet legend="How much" error={problem ?? fieldError(start.error, "amount")}>
        <div className="flex flex-col gap-3">
          {options.choices.map((item) => (
            <RadioCard
              key={item.key}
              name="pay-amount"
              value={item.key}
              checked={choice === item.key}
              onChange={() => {
                setChoice(item.key);
                setProblem(null);
              }}
              title={cedis(item.amount)}
              description={item.due_on ? `The instalment due ${longDate(item.due_on)}` : item.label}
            />
          ))}
          {options.allow_part && (
            <RadioCard
              name="pay-amount"
              value="other"
              checked={choice === "other"}
              onChange={() => {
                setChoice("other");
                setProblem(null);
              }}
              title="Another amount"
              description={`At least ${cedis(options.minimum)}, up to ${cedis(options.balance)}`}
            />
          )}
        </div>
      </FieldSet>
      {choice === "other" && (
        <Field id="pay-other" label="Amount (GH₵)" required className="max-w-60">
          {(props) => (
            <Input
              {...props}
              inputMode="decimal"
              placeholder="250.00"
              value={other}
              onChange={(event) => {
                setOther(event.target.value);
                setProblem(null);
              }}
            />
          )}
        </Field>
      )}
      <FieldSet legend="Pay with">
        <div className="grid gap-3 sm:grid-cols-2">
          {options.methods.map((item) => (
            <RadioCard
              key={item.key}
              name="pay-method"
              value={item.key}
              checked={method === item.key}
              onChange={() => setMethod(item.key)}
              title={
                <span className="inline-flex items-center gap-2">
                  {item.key === "card" ? (
                    <CreditCard aria-hidden="true" className="size-4" />
                  ) : (
                    <Smartphone aria-hidden="true" className="size-4" />
                  )}
                  {item.label}
                </span>
              }
              description={
                item.key === "card"
                  ? "Visa or Mastercard"
                  : "MTN, Telecel or AirtelTigo: approve it on your phone"
              }
            />
          ))}
        </div>
      </FieldSet>
      <p className="flex items-start gap-2 font-sans text-caption text-muted">
        <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        You’ll finish on Paystack’s secure page, then come back here. The money goes to the school,
        and your receipt follows as soon as it arrives.
      </p>
      <div>
        <Button
          type="submit"
          disabled={!valid}
          loading={start.isPending || leaving}
          loadingText="Opening Paystack…"
        >
          {valid ? `Pay ${cedis(amountToSend(amount))}` : "Pay"}
        </Button>
      </div>
    </form>
  );
}

/** "Pay online" on a parent's invoice: Mobile Money or card through Paystack. */
export function PayOnline({ invoiceId, balance }: { invoiceId: string; balance: string }) {
  const owing = toAmount(balance) > 0;
  const options = usePayOptions(invoiceId, owing);
  if (!owing) return null;
  return (
    <section aria-labelledby="pay-heading" className={card}>
      <h2 id="pay-heading" className="font-display text-title text-ink">
        Pay online
      </h2>
      <div className="mt-4">
        {options.isPending ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : options.isError ? (
          <Alert tone="danger" role="alert">
            {message(options.error)}
          </Alert>
        ) : !options.data.available ? (
          <p className="font-sans text-body-sm text-muted">{options.data.reason}</p>
        ) : (
          <div className="flex flex-col gap-4">
            {options.data.pending && (
              <Alert tone="info" title="You started a payment">
                {`${cedis(options.data.pending.amount)} at ${clock(options.data.pending.created_at)}. If you approved it, `}
                <Link
                  href={`/parent/fees/${invoiceId}?checkout=${encodeURIComponent(options.data.pending.reference)}`}
                  className="font-bold underline"
                >
                  check it
                </Link>
                {" before paying again."}
              </Alert>
            )}
            <PayForm key={options.dataUpdatedAt} invoiceId={invoiceId} options={options.data} />
          </div>
        )}
      </div>
    </section>
  );
}

/** Back from Paystack (?checkout=<reference>): did the payment go through? */
export function PaymentReturn({ reference }: { reference: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const verify = useVerifyPayment(reference);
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
          <p>{message(verify.error)}</p>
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
  const result = verify.data;
  const text = checkoutText(result.status, result.payment?.receipt_number ?? null, result.message);
  return (
    <Alert
      tone={text.tone}
      role={text.tone === "danger" ? "alert" : "status"}
      title={`${text.title} · ${cedis(result.amount)}`}
    >
      <div className="flex flex-col gap-2">
        <p>{text.body}</p>
        <div className="flex gap-2">
          {result.status === "pending" && (
            <Button size="sm" variant="outline" onClick={() => void verify.refetch()}>
              Check again
            </Button>
          )}
          {result.status !== "pending" && (
            <Button size="sm" variant="ghost" onClick={dismiss}>
              Dismiss
            </Button>
          )}
        </div>
      </div>
    </Alert>
  );
}
