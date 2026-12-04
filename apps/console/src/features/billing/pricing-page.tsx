"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Switch } from "@repo/ui/switch";
import { Textarea } from "@repo/ui/textarea";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/forms";

import {
  useCreatePlan,
  useDeleteAddOn,
  usePricing,
  useSaveAddOn,
  useSavePricing,
  type AddOn,
  type Pricing,
} from "./api";
import {
  ADDON_APPLIES,
  ADDON_CHARGES,
  addOnForm,
  addOnInput,
  emptyPlanForm,
  planChanges,
  planErrorsFromApi,
  planForm,
  policyForm,
  validateAddOn,
  validatePlan,
  type AddOnForm,
  type PlanErrors,
  type PlanForm,
} from "./pricing-form";

function PlanFields({
  form,
  errors,
  pricing,
  disabled,
  onChange,
  idPrefix,
  isNew = false,
}: {
  form: PlanForm;
  errors: PlanErrors;
  pricing: Pricing;
  disabled: boolean;
  onChange: (form: PlanForm) => void;
  idPrefix: string;
  isNew?: boolean;
}) {
  const set = <K extends keyof PlanForm>(key: K, value: PlanForm[K]) =>
    onChange({ ...form, [key]: value });
  const graceChoices = pricing.grace_choices.includes(Number(form.grace_days))
    ? pricing.grace_choices
    : [...pricing.grace_choices, Number(form.grace_days)].sort((a, b) => a - b);
  const per = form.per === "year" ? "year" : "term";

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {isNew && (
          <Field
            id={`${idPrefix}-code`}
            label="Code"
            required
            error={errors.code}
            hint="Used in links and reports; can’t be changed later."
          >
            {(control) => (
              <Input
                {...control}
                value={form.code}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(event) => set("code", event.target.value.toLowerCase())}
                placeholder="termly-plus"
              />
            )}
          </Field>
        )}
        <Field id={`${idPrefix}-label`} label="Plan name" required error={errors.label}>
          {(control) => (
            <Input
              {...control}
              value={form.label}
              disabled={disabled}
              onChange={(event) => set("label", event.target.value)}
            />
          )}
        </Field>
        <Field id={`${idPrefix}-per`} label="Billing cycle" error={errors.per}>
          {(control) => (
            <NativeSelect
              {...control}
              value={form.per}
              disabled={disabled}
              onChange={(event) => set("per", event.target.value)}
            >
              {pricing.cycles.map((cycle) => (
                <option key={cycle.code} value={cycle.code}>
                  {cycle.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field
          id={`${idPrefix}-price`}
          label="Price per student (GH₵)"
          required
          error={errors.price_per_student}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={form.price_per_student}
              disabled={disabled}
              onChange={(event) => set("price_per_student", event.target.value)}
            />
          )}
        </Field>
        <Field
          id={`${idPrefix}-minimum`}
          label="Minimum charge per invoice (GH₵)"
          error={errors.minimum_charge}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={form.minimum_charge}
              disabled={disabled}
              onChange={(event) => set("minimum_charge", event.target.value)}
            />
          )}
        </Field>
        <Field
          id={`${idPrefix}-grace`}
          label="Grace period after due date"
          error={errors.grace_days}
        >
          {(control) => (
            <NativeSelect
              {...control}
              value={form.grace_days}
              disabled={disabled}
              onChange={(event) => set("grace_days", event.target.value)}
            >
              {graceChoices.map((days) => (
                <option key={days} value={days}>
                  {days === 0 ? "None" : `${days} days`}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field
          id={`${idPrefix}-sms`}
          label={`Free SMS credits per ${per}`}
          error={errors.free_sms_credits}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="numeric"
              value={form.free_sms_credits}
              disabled={disabled}
              onChange={(event) => set("free_sms_credits", event.target.value)}
            />
          )}
        </Field>
      </div>
      <div className="flex flex-col gap-3">
        <Checkbox label="All core modules" checked disabled description="Always included." />
        <Checkbox
          label="Optional modules included at no extra cost"
          checked={form.includes_optional_modules}
          disabled={disabled}
          onChange={(event) => set("includes_optional_modules", event.target.checked)}
        />
        <Checkbox
          label="Available for new schools"
          checked={form.available_for_new}
          disabled={disabled}
          onChange={(event) => set("available_for_new", event.target.checked)}
        />
      </div>
    </div>
  );
}

function NewPlanDialog({
  pricing,
  open,
  onOpenChange,
}: {
  pricing: Pricing;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="New plan"
        description="Schools on other plans aren’t affected. A new plan is offered to new schools straight away unless you untick it."
        size="lg"
      >
        <NewPlanForm pricing={pricing} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function NewPlanForm({ pricing, onDone }: { pricing: Pricing; onDone: () => void }) {
  const create = useCreatePlan();
  const [form, setForm] = useState<PlanForm>(emptyPlanForm);
  const [errors, setErrors] = useState<PlanErrors>({});
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validatePlan(form, { isNew: true });
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    create.mutate(planChanges(form), {
      onSuccess: onDone,
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setProblem(FALLBACK_ERROR);
          return;
        }
        const fields: PlanErrors = {};
        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          if (messages[0]) fields[key as keyof PlanForm] = messages[0];
        }
        setErrors(fields);
        if (Object.keys(fields).length === 0) setProblem(error.message || FALLBACK_ERROR);
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <PlanFields
          form={form}
          errors={errors}
          pricing={pricing}
          disabled={false}
          onChange={setForm}
          idPrefix="new-plan"
          isNew
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={create.isPending} loadingText="Creating…">
          <Plus aria-hidden="true" /> Create plan
        </Button>
      </DialogFooter>
    </form>
  );
}

function AddOnDialogForm({ addon, onDone }: { addon: AddOn | null; onDone: () => void }) {
  const save = useSaveAddOn(addon?.id ?? null);
  const [form, setForm] = useState<AddOnForm>(() => addOnForm(addon));
  const [errors, setErrors] = useState<Partial<Record<keyof AddOnForm, string>>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const set = <K extends keyof AddOnForm>(key: K, value: AddOnForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateAddOn(form);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    save.mutate(addOnInput(form), {
      onSuccess: onDone,
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setProblem(FALLBACK_ERROR);
          return;
        }
        const fields: Partial<Record<keyof AddOnForm, string>> = {};
        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          if (messages[0]) fields[key as keyof AddOnForm] = messages[0];
        }
        setErrors(fields);
        if (Object.keys(fields).length === 0) setProblem(error.message || FALLBACK_ERROR);
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field label="Name" required error={errors.name}>
          {(control) => (
            <Input
              {...control}
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Extra SMS bundle · 5,000"
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (GH₵)" required error={errors.price}>
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                value={form.price}
                onChange={(event) => set("price", event.target.value)}
              />
            )}
          </Field>
          <Field label="Charged" error={errors.charge}>
            {(control) => (
              <NativeSelect
                {...control}
                value={form.charge}
                onChange={(event) => set("charge", event.target.value)}
              >
                {ADDON_CHARGES.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Applies to" error={errors.applies_to}>
            {(control) => (
              <NativeSelect
                {...control}
                value={form.applies_to}
                onChange={(event) => set("applies_to", event.target.value)}
              >
                {ADDON_APPLIES.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            label="SMS credits it adds"
            error={errors.sms_credits}
            hint="For SMS bundles; 0 for anything else."
          >
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={form.sms_credits}
                onChange={(event) => set("sms_credits", event.target.value)}
              />
            )}
          </Field>
        </div>
        <Checkbox
          label="The price is a starting price (“From GH₵ …”)"
          checked={form.price_is_minimum}
          onChange={(event) => set("price_is_minimum", event.target.checked)}
        />
        <Checkbox
          label="Can be added to schools"
          checked={form.is_active}
          onChange={(event) => set("is_active", event.target.checked)}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="brand" loading={save.isPending} loadingText="Saving…">
          {addon ? "Save add-on" : "Add add-on"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function AddOnsCard({ addons, manage }: { addons: AddOn[]; manage: boolean }) {
  const remove = useDeleteAddOn();
  const [editing, setEditing] = useState<AddOn | "new" | null>(null);
  const [removing, setRemoving] = useState<AddOn | null>(null);

  return (
    <Card aria-labelledby="addons-heading">
      <CardHeader>
        <CardTitle id="addons-heading">Add-ons</CardTitle>
        {manage && (
          <Button variant="outline" size="sm" onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" /> Add add-on
          </Button>
        )}
      </CardHeader>
      {remove.isError && (
        <Alert tone="danger" role="alert" className="mb-4">
          {remove.error.message}
        </Alert>
      )}
      {addons.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">No add-ons yet.</p>
      ) : (
        <div className="relative -mx-2 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left font-sans">
            <caption className="sr-only">Add-ons schools can buy</caption>
            <thead>
              <tr className="border-b border-line text-micro font-bold tracking-[0.08em] text-muted uppercase">
                <th scope="col" className="px-2 py-3">
                  Add-on
                </th>
                <th scope="col" className="px-2 py-3">
                  Price
                </th>
                <th scope="col" className="px-2 py-3">
                  Applies to
                </th>
                {manage && (
                  <th scope="col" className="px-2 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {addons.map((addon) => (
                <tr key={addon.id} className="border-b border-line last:border-0">
                  <td className="px-2 py-3 text-body-sm font-bold text-ink">
                    {addon.name}
                    {!addon.is_active && (
                      <Badge className="ml-2" tone="neutral">
                        Hidden
                      </Badge>
                    )}
                  </td>
                  <td className="px-2 py-3 text-body-sm text-ink">{addon.price_display}</td>
                  <td className="px-2 py-3 text-body-sm text-muted">{addon.applies_to_label}</td>
                  {manage && (
                    <td className="px-2 py-3 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" onClick={() => setEditing(addon)}>
                        <Pencil aria-hidden="true" />
                        <span className="sr-only">{`Edit ${addon.name}`}</span>
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setRemoving(addon)}>
                        <Trash2 aria-hidden="true" />
                        <span className="sr-only">{`Delete ${addon.name}`}</span>
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent
          title={editing === "new" || editing === null ? "Add an add-on" : `Edit ${editing.name}`}
        >
          {editing !== null && (
            <AddOnDialogForm
              addon={editing === "new" ? null : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent
          size="sm"
          title={`Delete ${removing?.name ?? "this add-on"}?`}
          description="Only add-ons no school has can be deleted. To stop offering one that schools have, edit it and untick “Can be added to schools”."
        >
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() =>
                removing &&
                remove.mutate(removing.id, {
                  onSettled: () => setRemoving(null),
                })
              }
            >
              Delete add-on
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function PricingEditor({ pricing }: { pricing: Pricing }) {
  const { can } = useSession();
  const manage = can("billing.manage");
  const save = useSavePricing();
  const [plans, setPlans] = useState(() => pricing.plans.map(planForm));
  const [policy, setPolicy] = useState(() => policyForm(pricing.policy));
  const [base, setBase] = useState(pricing);
  const [errors, setErrors] = useState<Record<string, PlanErrors>>({});
  const [saved, setSaved] = useState(false);
  const [creating, setCreating] = useState(false);

  const original = JSON.stringify({
    plans: base.plans.map(planForm),
    policy: policyForm(base.policy),
  });
  const dirty = JSON.stringify({ plans, policy }) !== original;
  // New data from the API (a plan added, saved elsewhere) while nothing is being edited.
  if (pricing !== base && !dirty) {
    setBase(pricing);
    setPlans(pricing.plans.map(planForm));
    setPolicy(policyForm(pricing.policy));
  }

  function discard() {
    setPlans(base.plans.map(planForm));
    setPolicy(policyForm(base.policy));
    setErrors({});
    save.reset();
  }

  function submit() {
    setSaved(false);
    const found: Record<string, PlanErrors> = {};
    for (const plan of plans) {
      const planErrors = validatePlan(plan);
      if (Object.keys(planErrors).length > 0) found[plan.code] = planErrors;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { plans: plans.map(planChanges), policy },
      {
        onSuccess: (next) => {
          setBase(next);
          setPlans(next.plans.map(planForm));
          setPolicy(policyForm(next.policy));
          setSaved(true);
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            setErrors(
              planErrorsFromApi(
                error.fieldErrors,
                plans.map((p) => p.code),
              ),
            );
          }
        },
      },
    );
  }

  const updatePlan = (code: string, next: PlanForm) => {
    setSaved(false);
    setPlans((current) => current.map((plan) => (plan.code === code ? next : plan)));
  };

  return (
    <>
      <PageHeader
        eyebrow="Billing / Plans & pricing"
        title="Plans & pricing"
        description="Schools pay per enrolled student, either every term or once a year."
        actions={
          manage && (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" /> New plan
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-6">
        {!manage && <Alert tone="info">Your role can see pricing but not change it.</Alert>}

        <div className="grid items-start gap-6 xl:grid-cols-2">
          {plans.map((plan) => {
            const row = base.plans.find((p) => p.code === plan.code);
            return (
              <Card key={plan.code} aria-labelledby={`plan-${plan.code}`}>
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 id={`plan-${plan.code}`} className="text-display-md text-ink">
                      {plan.label || row?.label}
                    </h2>
                    {row?.blurb && <p className="font-sans text-body-sm text-muted">{row.blurb}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Badge>
                      {row?.schools ?? 0} {row?.schools === 1 ? "school" : "schools"}
                    </Badge>
                    <Switch
                      label={`Offer ${plan.label || "this plan"}`}
                      checked={plan.is_active}
                      disabled={!manage}
                      onCheckedChange={(on) => updatePlan(plan.code, { ...plan, is_active: on })}
                    />
                  </div>
                </div>
                {!plan.is_active && (
                  <p className="mb-4 rounded-lg bg-surface-sunken px-4 py-3 font-sans text-body-sm text-ink-soft">
                    Switched off: no school can choose it. Schools already on it keep it until they
                    switch.
                  </p>
                )}
                <PlanFields
                  form={plan}
                  errors={errors[plan.code] ?? {}}
                  pricing={pricing}
                  disabled={!manage}
                  onChange={(next) => updatePlan(plan.code, next)}
                  idPrefix={`plan-${plan.code}`}
                />
              </Card>
            );
          })}
        </div>

        <Card aria-labelledby="policy-heading">
          <CardHeader>
            <CardTitle id="policy-heading">
              When a subscription ends after the grace period
            </CardTitle>
          </CardHeader>
          <fieldset className="min-w-0" disabled={!manage}>
            <legend className="sr-only">What happens to an unpaid school</legend>
            <div className="flex flex-col">
              {pricing.policy.after_grace_choices.map((choice) => (
                <label
                  key={choice.code}
                  className="flex min-h-11 cursor-pointer items-center gap-3 font-sans text-body-sm text-ink"
                >
                  <input
                    type="radio"
                    name="after-grace"
                    value={choice.code}
                    checked={policy.after_grace === choice.code}
                    onChange={() => {
                      setSaved(false);
                      setPolicy((current) => ({ ...current, after_grace: choice.code }));
                    }}
                    className="size-5 cursor-pointer accent-success"
                  />
                  {choice.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Checkbox
            className="mt-3"
            label={`Send reminders ${pricing.policy.reminder_days.join(", ").replace(/, (\d+)$/, " and $1")} days before renewal`}
            checked={policy.send_reminders}
            disabled={!manage}
            onChange={(event) => {
              setSaved(false);
              setPolicy((current) => ({ ...current, send_reminders: event.target.checked }));
            }}
          />
        </Card>

        <Card aria-labelledby="invoice-text-heading">
          <CardHeader>
            <CardTitle id="invoice-text-heading">On every invoice</CardTitle>
          </CardHeader>
          <div className="grid gap-5 lg:grid-cols-2">
            <Field
              label="Company address"
              hint="Shown under the KenteEdu name on invoices and receipts."
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={3}
                  maxLength={200}
                  disabled={!manage}
                  value={policy.company_address}
                  onChange={(event) => {
                    setSaved(false);
                    setPolicy((current) => ({ ...current, company_address: event.target.value }));
                  }}
                />
              )}
            </Field>
            <Field label="Bank details" hint="For schools that pay by bank transfer.">
              {(control) => (
                <Textarea
                  {...control}
                  rows={3}
                  maxLength={1000}
                  disabled={!manage}
                  value={policy.bank_details}
                  onChange={(event) => {
                    setSaved(false);
                    setPolicy((current) => ({ ...current, bank_details: event.target.value }));
                  }}
                />
              )}
            </Field>
          </div>
        </Card>

        <AddOnsCard addons={pricing.addons} manage={manage} />

        {manage && (
          <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
            <p role="status" className="mr-auto font-sans text-body-sm text-muted">
              {save.isError
                ? ""
                : saved && !dirty
                  ? "Pricing saved."
                  : dirty
                    ? "You have unsaved changes."
                    : ""}
            </p>
            {save.isError && (
              <Alert tone="danger" role="alert" className="mr-auto">
                {save.error.message || FALLBACK_ERROR}
              </Alert>
            )}
            <Button variant="ghost" className="text-success" disabled={!dirty} onClick={discard}>
              Discard
            </Button>
            <Button
              loading={save.isPending}
              loadingText="Saving…"
              disabled={!dirty}
              onClick={submit}
            >
              <Check aria-hidden="true" /> Save pricing
            </Button>
          </div>
        )}
      </div>

      <NewPlanDialog pricing={pricing} open={creating} onOpenChange={setCreating} />
    </>
  );
}

function PricingContent() {
  const pricing = usePricing();
  if (pricing.isPending) {
    return (
      <div role="status" aria-label="Loading pricing" className="flex flex-col gap-6">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }
  if (pricing.isError) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <Alert tone="danger" role="alert" title="We couldn’t load pricing">
          {pricing.error.message}
        </Alert>
        <Button variant="outline" className="self-start" onClick={() => void pricing.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <PricingEditor pricing={pricing.data} />;
}

/** Screen 02/07: plans, what happens after the grace period, add-ons. */
export function PricingPage() {
  return (
    <RequiresPermission permission="billing.view" title="Plans & pricing">
      <PricingContent />
    </RequiresPermission>
  );
}
