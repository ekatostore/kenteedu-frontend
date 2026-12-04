"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { cedis } from "@/lib/format";

import { useInvoice, useSavePlan, type Invoice } from "./api";
import {
  fromPesewas,
  newItemKey,
  planProblems,
  splitPlan,
  toPesewas,
  type Instalment,
} from "./fees";

const isoToday = () => new Date().toISOString().slice(0, 10);

function PlanForm({ invoice, onDone }: { invoice: Invoice; onDone: (text: string) => void }) {
  const save = useSavePlan();
  const today = isoToday();
  const limit = invoice.max_instalments;
  const [steps, setSteps] = useState<Instalment[]>(() =>
    invoice.plan
      ? invoice.plan.instalments.map((step) => ({
          key: newItemKey(),
          due_on: step.due_on,
          amount: String(step.amount),
        }))
      : splitPlan(invoice.balance, Math.min(limit ?? 3, 3), today),
  );
  const [note, setNote] = useState(invoice.plan?.note ?? "");
  const [problems, setProblems] = useState<string[]>([]);
  const sum = steps.reduce((total, step) => total + (toPesewas(step.amount) ?? 0), 0);
  const update = (key: string, next: Partial<Instalment>) =>
    setSteps((current) => current.map((step) => (step.key === key ? { ...step, ...next } : step)));

  function submit() {
    const found = planProblems(steps, invoice.balance, limit, today);
    setProblems(found);
    if (found.length > 0) return;
    save.mutate(
      {
        id: invoice.id,
        note: note.trim(),
        instalments: steps.map((step) => ({
          due_on: step.due_on,
          amount: fromPesewas(toPesewas(step.amount) ?? 0),
        })),
      },
      { onSuccess: () => onDone(`Payment plan saved for ${invoice.student.full_name}.`) },
    );
  }

  return (
    <>
      <DialogBody>
        <p className="font-sans text-body-sm text-ink-soft">
          {`${invoice.number} · balance ${cedis(invoice.balance)}${limit ? ` · up to ${limit} instalments` : ""}. The family is marked as “promised to pay”.`}
        </p>
        {(problems.length > 0 || save.isError) && (
          <Alert tone="danger" role="alert">
            {problems[0] ?? (save.error instanceof ApiError ? save.error.message : FALLBACK_ERROR)}
          </Alert>
        )}
        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step.key} className="flex flex-wrap items-end gap-3">
              <Field
                id={`plan-date-${step.key}`}
                label={`Instalment ${index + 1} due`}
                className="min-w-40 flex-1"
              >
                {(props) => (
                  <Input
                    {...props}
                    type="date"
                    min={today}
                    value={step.due_on}
                    onChange={(event) => update(step.key, { due_on: event.target.value })}
                  />
                )}
              </Field>
              <Field id={`plan-amount-${step.key}`} label="Amount (GH₵)" className="w-36">
                {(props) => (
                  <Input
                    {...props}
                    inputMode="decimal"
                    value={step.amount}
                    onChange={(event) => update(step.key, { amount: event.target.value })}
                  />
                )}
              </Field>
              <Button
                variant="ghost"
                size="icon"
                className="text-danger-ink"
                disabled={steps.length === 1}
                onClick={() =>
                  setSteps((current) => current.filter((other) => other.key !== step.key))
                }
              >
                <Trash2 aria-hidden="true" />
                <span className="sr-only">{`Remove instalment ${index + 1}`}</span>
              </Button>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          {(!limit || steps.length < limit) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setSteps((current) =>
                  splitPlan(invoice.balance, current.length + 1, current[0]?.due_on || today),
                )
              }
            >
              <Plus aria-hidden="true" /> Add an instalment
            </Button>
          )}
          <p
            className={`ms-auto font-sans text-body-sm ${sum === (toPesewas(invoice.balance) ?? 0) ? "text-success-ink" : "text-danger-ink"}`}
          >
            {`Adds up to ${cedis(fromPesewas(sum))} of ${cedis(invoice.balance)}`}
          </p>
        </div>
        <Field id="plan-note" label="Note" optional>
          {(props) => (
            <Textarea
              {...props}
              rows={2}
              maxLength={300}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button loading={save.isPending} loadingText="Saving…" onClick={submit}>
          Save payment plan
        </Button>
      </DialogFooter>
    </>
  );
}

/** "Set up payment plan" (08/14): instalments that add up to the balance. */
export function PlanDialog({
  invoiceId,
  onOpenChange,
  onDone,
}: {
  invoiceId: string | null;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const invoice = useInvoice(invoiceId ?? "");
  return (
    <Dialog open={invoiceId !== null} onOpenChange={onOpenChange}>
      <DialogContent title="Payment plan" size="lg">
        {invoice.isPending ? (
          <DialogBody>
            <Skeleton className="h-48 rounded-xl" />
          </DialogBody>
        ) : invoice.isError ? (
          <DialogBody>
            <Alert tone="danger" role="alert">
              {invoice.error.message}
            </Alert>
          </DialogBody>
        ) : (
          <PlanForm
            key={invoice.data.id}
            invoice={invoice.data}
            onDone={(text) => {
              onDone(text);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
