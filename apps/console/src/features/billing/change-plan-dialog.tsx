"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { useState, type FormEvent } from "react";

import { longDate, parseDay } from "@/lib/format";

import { usePricing, useSubscription, useUpdateSubscription, type SubscriptionDetail } from "./api";
import { DISCOUNTS } from "./statuses";

function ChangePlanForm({ detail, onDone }: { detail: SubscriptionDetail; onDone: () => void }) {
  const pricing = usePricing();
  const update = useUpdateSubscription(detail.school.id);
  const [plan, setPlan] = useState(detail.next_plan?.code ?? detail.plan.code);
  const [discount, setDiscount] = useState(detail.discount || "none");
  const plans = (pricing.data?.plans ?? []).filter(
    (option) => option.is_active || option.code === detail.plan.code,
  );
  const renews = detail.renews_on ? longDate(parseDay(detail.renews_on)) : "the next renewal";

  function submit(event: FormEvent) {
    event.preventDefault();
    const changes: { next_plan?: string | null; discount?: string } = {};
    const currentNext = detail.next_plan?.code ?? detail.plan.code;
    if (plan !== currentNext) changes.next_plan = plan === detail.plan.code ? null : plan;
    if (discount !== (detail.discount || "none")) changes.discount = discount;
    if (Object.keys(changes).length === 0) {
      onDone();
      return;
    }
    update.mutate(changes, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {update.isError && (
          <Alert tone="danger" role="alert">
            {update.error.message}
          </Alert>
        )}
        <p className="font-sans text-body-sm text-ink">
          Now on the <strong>{detail.plan.label}</strong>. A different plan starts at renewal (
          {renews}); the invoice for that period uses it.
        </p>
        {pricing.isPending ? (
          <Skeleton className="h-12 rounded-md" />
        ) : (
          <Field label="Plan from the next renewal">
            {(control) => (
              <NativeSelect
                {...control}
                value={plan}
                onChange={(event) => setPlan(event.target.value)}
              >
                {plans.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.code === detail.plan.code ? `${option.label} (keep)` : option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
        <Field
          label="Discount"
          hint="Used on invoices issued from now on. Invoices already issued keep theirs."
        >
          {(control) => (
            <NativeSelect
              {...control}
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
            >
              {DISCOUNTS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="brand" loading={update.isPending} loadingText="Saving…">
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

function Loader({ schoolId, onDone }: { schoolId: string; onDone: () => void }) {
  const detail = useSubscription(schoolId);
  if (detail.isPending) {
    return (
      <DialogBody>
        <Skeleton className="h-40 rounded-lg" />
      </DialogBody>
    );
  }
  if (detail.isError) {
    return (
      <DialogBody>
        <Alert tone="danger" role="alert">
          {detail.error.message}
        </Alert>
      </DialogBody>
    );
  }
  return <ChangePlanForm detail={detail.data} onDone={onDone} />;
}

/** "Change plan" (02/06, 02/08): the plan from the next renewal, and the discount. */
export function ChangePlanDialog({
  school,
  open,
  onOpenChange,
}: {
  school: { id: string; name: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`Change plan${school ? ` · ${school.name}` : ""}`}>
        {school && <Loader schoolId={school.id} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
