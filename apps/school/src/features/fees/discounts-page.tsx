"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Check, Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { StudentPicker } from "@/features/guardians/student-picker";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, count } from "@/lib/format";

import {
  useApproveDiscount,
  useDeleteDiscount,
  useDiscount,
  useDiscounts,
  useFeeTerms,
  useSaveDiscount,
  type DiscountDetail,
  type FeeTerms,
} from "./api";
import {
  DISCOUNT_RULES,
  discountBody,
  discountType,
  discountValuesFrom,
  validateDiscount,
  type DiscountErrors,
  type DiscountValues,
} from "./fees";
import { FeesFrame } from "./fees-frame";
import { TermPicker } from "./overview-page";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function DiscountForm({
  discount,
  terms,
  canApprove,
  onDone,
}: {
  discount: DiscountDetail | null;
  terms: FeeTerms["results"];
  canApprove: boolean;
  onDone: (text: string) => void;
}) {
  const { can } = useSession();
  const save = useSaveDiscount();
  const remove = useDeleteDiscount();
  const [values, setValues] = useState<DiscountValues>(() => discountValuesFrom(discount));
  const [errors, setErrors] = useState<DiscountErrors>({});
  const [confirming, setConfirming] = useState(false);
  const set = (next: Partial<DiscountValues>) => setValues((current) => ({ ...current, ...next }));
  const manual = values.rule === "manual";

  function submit() {
    const found = validateDiscount(
      values,
      terms.map((term) => term.id),
    );
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { id: discount?.id, body: discountBody(values) },
      {
        onSuccess: (saved) => onDone(`${saved.name} is saved.`),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: DiscountErrors = {};
          for (const key of ["name", "value", "early_until", "until_term", "students"] as const) {
            const text = failure.fieldErrors[key]?.[0];
            if (text) fields[key] = text;
          }
          setErrors(fields);
        },
      },
    );
  }

  const showError = (save.isError && Object.keys(errors).length === 0) || remove.isError;
  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {showError && (
        <Alert tone="danger" role="alert">
          {message(save.error ?? remove.error)}
        </Alert>
      )}
      <Field id="discount-name" label="Name" required error={errors.name}>
        {(props) => (
          <Input
            {...props}
            maxLength={80}
            value={values.name}
            onChange={(event) => set({ name: event.target.value })}
          />
        )}
      </Field>
      <Field id="discount-rule" label="Kind of discount">
        {(props) => (
          <NativeSelect
            {...props}
            value={values.rule}
            disabled={discount !== null}
            onChange={(event) => set({ rule: event.target.value })}
          >
            {DISCOUNT_RULES.map((rule) => (
              <option key={rule.value} value={rule.value}>
                {rule.label}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <FieldSet legend="Worth">
        <div className="flex flex-wrap gap-x-6">
          {(
            [
              ["percent", "Percentage"],
              ["amount", "Fixed amount"],
            ] as const
          ).map(([kind, label]) => (
            <label
              key={kind}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink"
            >
              <input
                type="radio"
                name="discount-kind"
                className="size-5 accent-success"
                checked={values.kind === kind}
                onChange={() => set({ kind })}
              />
              {label}
            </label>
          ))}
        </div>
      </FieldSet>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="discount-value"
          label={values.kind === "percent" ? "Value (%)" : "Value (GH₵)"}
          required
          error={errors.value}
        >
          {(props) => (
            <Input
              {...props}
              inputMode="decimal"
              value={values.value}
              onChange={(event) => set({ value: event.target.value })}
            />
          )}
        </Field>
        <Field id="discount-applies" label="Applies to">
          {(props) => (
            <NativeSelect
              {...props}
              value={values.applies_to}
              onChange={(event) =>
                set({ applies_to: event.target.value === "tuition" ? "tuition" : "all" })
              }
            >
              <option value="all">All fees</option>
              <option value="tuition">Tuition only</option>
            </NativeSelect>
          )}
        </Field>
      </div>
      {values.rule === "early_payment" && (
        <Field
          id="discount-early"
          label="When the rest is paid by"
          required
          error={errors.early_until}
        >
          {(props) => (
            <Input
              {...props}
              type="date"
              value={values.early_until}
              onChange={(event) => set({ early_until: event.target.value })}
            />
          )}
        </Field>
      )}
      {manual && (
        <StudentPicker
          idPrefix="discount-students"
          label="Students"
          picked={values.students}
          error={errors.students}
          onChange={(students) => set({ students })}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="discount-from" label="From" optional>
          {(props) => (
            <NativeSelect
              {...props}
              value={values.from_term}
              onChange={(event) => set({ from_term: event.target.value })}
            >
              <option value="">Any term</option>
              {terms.map((term) => (
                <option key={term.id} value={term.id}>
                  {term.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id="discount-until" label="Until" optional error={errors.until_term}>
          {(props) => (
            <NativeSelect
              {...props}
              value={values.until_term}
              onChange={(event) => set({ until_term: event.target.value })}
            >
              <option value="">No end</option>
              {terms.map((term) => (
                <option key={term.id} value={term.id}>
                  {term.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      {!canApprove && (
        <p className="rounded-xl bg-info-soft px-4 py-3 font-sans text-body-sm text-ink">
          {manual
            ? "A School Admin approves this scholarship, and each student you add, before it applies to anyone."
            : "A School Admin approves this discount before it applies to anyone. Changing its value or terms later needs approving again."}
        </p>
      )}
      {discount?.awaiting_approval && (
        <p className="font-sans text-body-sm font-bold text-warning-ink">
          Waiting for a School Admin’s approval.
        </p>
      )}
      <Checkbox
        checked={values.active}
        onChange={(event) => set({ active: event.target.checked })}
        label="Active"
        description="Applied when the next invoices are made. Invoices already made keep their discounts."
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="brand" loading={save.isPending} loadingText="Saving…">
          <Check aria-hidden="true" /> Save
        </Button>
        {discount &&
          can("fees", "delete") &&
          (confirming ? (
            <Button
              variant="danger"
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() =>
                remove.mutate(discount.id, {
                  onSuccess: () => onDone(`${discount.name} is deleted.`),
                })
              }
            >
              Yes, delete it
            </Button>
          ) : (
            <Button variant="ghost" className="text-danger-ink" onClick={() => setConfirming(true)}>
              Delete
            </Button>
          ))}
      </div>
    </form>
  );
}

function EditPanel({
  id,
  terms,
  canApprove,
  onDone,
}: {
  id: string;
  terms: FeeTerms["results"];
  canApprove: boolean;
  onDone: (text: string) => void;
}) {
  const detail = useDiscount(id);
  if (id && detail.isPending) return <Skeleton className="h-96 rounded-xl" />;
  if (id && detail.isError) {
    return (
      <Alert tone="danger" role="alert">
        {detail.error.message}
      </Alert>
    );
  }
  return (
    <DiscountForm
      key={id || "new"}
      discount={id ? (detail.data ?? null) : null}
      terms={terms}
      canApprove={canApprove}
      onDone={onDone}
    />
  );
}

function Discounts() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const term = params.get("term") ?? "";
  const editing = params.get("discount") ?? "";
  const list = useDiscounts(term);
  const terms = useFeeTerms();
  const approve = useApproveDiscount();
  const [notice, setNotice] = useState<string | null>(null);
  const canEdit = can("fees", "create") || can("fees", "edit");
  const data = list.data;

  function go(next: Record<string, string>) {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    const text = query.toString();
    router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
  }

  if (list.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (list.isError || !data) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the discounts">
        {list.error?.message ?? FALLBACK_ERROR}
      </Alert>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <div role="status" className={notice ? "" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      {approve.isError && (
        <Alert tone="danger" role="alert">
          {message(approve.error)}
        </Alert>
      )}
      <TermPicker id="discounts-term" value={term} onChange={(next) => go({ term: next })} />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Students with a discount"
          value={count(data.students_with_discount)}
          detail={
            data.share_of_students === null ? undefined : `${data.share_of_students}% of students`
          }
          bar="green"
        />
        <StatCard label="Value this term" value={cedis(data.value_this_term)} bar="gold" />
        <StatCard
          label="Scholarships"
          value={count(data.scholarships)}
          detail={
            data.waiting_approval > 0
              ? `${data.waiting_approval} waiting approval`
              : "None waiting approval"
          }
          bar={data.waiting_approval > 0 ? "red" : "ink"}
        />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <section aria-label="Discounts and scholarships" className={card}>
          {data.results.length === 0 ? (
            <p className="py-6 text-center font-sans text-body-sm text-muted">
              No discounts or scholarships yet.
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-left font-sans">
                <caption className="sr-only">Discounts and scholarships</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {["Discount / scholarship", "Type", "Value", "Students", "Status"].map(
                      (name) => (
                        <th key={name} scope="col" className="px-3 py-3 font-bold">
                          {name}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.results.map((discount) => {
                    const students =
                      discount.rule === "manual"
                        ? discount.chosen_students
                        : discount.students_this_term;
                    const waiting = discount.waiting_approval ?? 0;
                    return (
                      <tr
                        key={discount.id}
                        className={cn(
                          "border-b border-line last:border-0",
                          discount.id === editing && "bg-accent-soft/40",
                        )}
                      >
                        <th scope="row" className="px-3 py-3 text-body-sm font-bold text-ink">
                          {canEdit ? (
                            <button
                              type="button"
                              className="text-left underline-offset-2 hover:underline"
                              onClick={() => go({ discount: discount.id })}
                            >
                              {discount.name}
                              <span className="sr-only">: edit</span>
                            </button>
                          ) : (
                            discount.name
                          )}
                        </th>
                        <td className="px-3 py-3 text-body-sm text-ink-soft">
                          {discountType(discount.rule)}
                        </td>
                        <td className="px-3 py-3 text-body-sm font-bold text-ink">
                          {discount.description}
                        </td>
                        <td className="px-3 py-3 text-body-sm text-ink">
                          {students === null || students === 0 ? "—" : count(students)}
                        </td>
                        <td className="px-3 py-3">
                          <span className="flex flex-wrap items-center gap-2">
                            <Badge tone={discount.active ? "success" : "neutral"}>
                              {discount.active ? "Active" : "Off"}
                            </Badge>
                            {(waiting > 0 || discount.awaiting_approval) && (
                              <>
                                <Badge tone="warning">
                                  {discount.awaiting_approval
                                    ? "Waiting for approval"
                                    : `${waiting} to approve`}
                                </Badge>
                                {data.can_approve && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    loading={approve.isPending && approve.variables === discount.id}
                                    loadingText="Approving…"
                                    onClick={() =>
                                      approve.mutate(discount.id, {
                                        onSuccess: (result) =>
                                          setNotice(
                                            discount.rule === "manual"
                                              ? `${discount.name} is approved: ${result.approved} ${result.approved === 1 ? "student" : "students"}.`
                                              : `${discount.name} is approved and applies from the next invoices.`,
                                          ),
                                      })
                                    }
                                  >
                                    Approve<span className="sr-only">{` ${discount.name}`}</span>
                                  </Button>
                                )}
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {canEdit && (
          <section
            aria-labelledby="discount-form-heading"
            className={cn(card, "flex flex-col gap-4")}
          >
            <div className="flex items-center gap-3">
              <h2 id="discount-form-heading" className="me-auto font-display text-title text-ink">
                {editing ? "Change discount" : "Add a scholarship or discount"}
              </h2>
              {editing && (
                <Button variant="ghost" size="sm" onClick={() => go({ discount: "" })}>
                  <Plus aria-hidden="true" /> New
                </Button>
              )}
            </div>
            {terms.isPending ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <EditPanel
                key={editing || "new"}
                id={editing}
                terms={terms.data?.results ?? []}
                canApprove={list.data?.can_approve ?? false}
                onDone={(text) => {
                  setNotice(text);
                  go({ discount: "" });
                }}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** Discounts & scholarships (08/13): applied when invoices are made. */
export function DiscountsPage() {
  return (
    <FeesFrame
      tab="discounts"
      description="Reductions applied automatically when invoices are made."
    >
      <Discounts />
    </FeesFrame>
  );
}
