"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Skeleton } from "@repo/ui/skeleton";
import { Plus, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useSchools } from "@/features/schools/api";
import { cedis } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import { useCreateInvoice, usePricing, useSubscription, type CreateInvoiceInput } from "./api";
import { invoiceLinesTotal, validateInvoice, type InvoiceDraft } from "./invoice-form";

export function invoicePath(number: string): string {
  return `/billing/invoices/${encodeURIComponent(number)}`;
}

function SchoolChooser({
  value,
  onChange,
  error,
}: {
  value: { id: string; name: string } | null;
  onChange: (school: { id: string; name: string } | null) => void;
  error?: string;
}) {
  const [q, setQ] = useState("");
  const schools = useSchools({ q, status: "", plan: "", region: "", page: 1 });
  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-field bg-surface-subtle px-4 py-3 font-sans">
        <p className="text-body-sm font-bold text-ink">{value.name}</p>
        <Button variant="ghost" size="sm" className="text-success" onClick={() => onChange(null)}>
          Change<span className="sr-only"> school</span>
        </Button>
      </div>
    );
  }
  const results = (schools.data?.results ?? []).slice(0, 6);
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-3"
      aria-describedby={error ? "ci-school-error" : undefined}
    >
      <legend className="mb-1 text-label text-ink-soft">
        School
        <span aria-hidden="true" className="text-danger">
          {" "}
          *
        </span>
      </legend>
      <div className="relative">
        <label htmlFor="ci-school-search" className="sr-only">
          Search schools
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
        />
        <Input
          id="ci-school-search"
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search school or subdomain"
          className="pl-10"
        />
      </div>
      {schools.isPending && <Skeleton className="h-24 rounded-lg" />}
      {schools.data && results.length === 0 && (
        <p className="font-sans text-body-sm text-muted">No schools match.</p>
      )}
      {results.length > 0 && (
        <ul className="flex flex-col gap-1">
          {results.map((school) => (
            <li key={school.id}>
              <button
                type="button"
                onClick={() => onChange({ id: school.id, name: school.name })}
                className="hover-tint flex min-h-11 w-full flex-col items-start rounded-lg border border-line px-3 py-2 text-left font-sans"
              >
                <span className="text-body-sm font-bold text-ink">{school.name}</span>
                <span className="text-caption text-muted">{school.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p id="ci-school-error" className="text-caption font-semibold text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function NextPeriod({ schoolId }: { schoolId: string }) {
  const subscription = useSubscription(schoolId);
  if (subscription.isPending) return <Skeleton className="h-5 w-56" />;
  if (subscription.isError) {
    return <p className="font-sans text-body-sm text-danger">{subscription.error.message}</p>;
  }
  const period = subscription.data.next_period;
  return (
    <p className="font-sans text-body-sm text-ink">
      Next period: <strong>{period.label || "not known yet"}</strong>
      {period.estimated && " (estimated: the school hasn’t set up its terms yet)"} ·{" "}
      {subscription.data.plan.label}
    </p>
  );
}

function CreateInvoiceForm({
  presetSchool,
  onDone,
}: {
  presetSchool: { id: string; name: string } | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const create = useCreateInvoice();
  const pricing = usePricing();
  const [draft, setDraft] = useState<InvoiceDraft>({
    school: presetSchool,
    kind: "next_period",
    students: "",
    lines: [{ description: "", quantity: "1", unit_price: "" }],
    addons: [],
    due_on: "",
    send: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const set = <K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const addons = (pricing.data?.addons ?? []).filter((addon) => addon.is_active);
  const total = invoiceLinesTotal(draft, pricing.data?.addons ?? []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const { errors: found, input } = validateInvoice(draft);
    setErrors(found);
    setProblem(null);
    if (!input) return;
    create.mutate(input as CreateInvoiceInput, {
      onSuccess: (invoice) => {
        onDone();
        router.push(invoicePath(invoice.number));
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setProblem(FALLBACK_ERROR);
          return;
        }
        const fields: Record<string, string> = {};
        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          // The API calls the lines "items"; the form calls them "lines".
          if (messages[0]) fields[key.replace(/^items\b/, "lines")] = messages[0];
        }
        setErrors(fields);
        setProblem(error.message || FALLBACK_ERROR);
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
        <SchoolChooser
          value={draft.school}
          onChange={(school) => set("school", school)}
          error={errors.school}
        />

        <fieldset className="min-w-0">
          <legend className="mb-2 text-label text-ink-soft">What to invoice</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                [
                  "next_period",
                  "The next period",
                  "Students × price, add-ons, discount and credit, as at renewal.",
                ],
                ["custom", "Other charges", "Lines you type and add-ons, e.g. a data migration."],
              ] as const
            ).map(([kind, title, description]) => (
              <label
                key={kind}
                className={cn(
                  "grid cursor-pointer grid-cols-[auto_1fr] items-start gap-x-3 gap-y-0.5 rounded-lg border p-4 font-sans",
                  "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
                  draft.kind === kind
                    ? "border-success shadow-[inset_0_0_0_1px_var(--color-success)]"
                    : "border-field",
                )}
              >
                <input
                  type="radio"
                  name="ci-kind"
                  value={kind}
                  checked={draft.kind === kind}
                  onChange={() => set("kind", kind)}
                  className="row-span-2 mt-0.5 size-5 cursor-pointer accent-success focus-visible:outline-none"
                />
                <span className="text-label text-ink">{title}</span>
                <span className="text-caption text-muted">{description}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {draft.kind === "next_period" ? (
          <>
            {draft.school && <NextPeriod schoolId={draft.school.id} />}
            <Field
              label="Students"
              optional
              error={errors.students}
              hint="Leave empty to count the students enrolled today."
            >
              {(control) => (
                <Input
                  {...control}
                  inputMode="numeric"
                  value={draft.students}
                  onChange={(event) => set("students", event.target.value)}
                />
              )}
            </Field>
          </>
        ) : (
          <>
            <fieldset className="flex min-w-0 flex-col gap-3">
              <legend className="mb-1 text-label text-ink-soft">Lines</legend>
              {draft.lines.map((line, index) => (
                <div
                  key={index}
                  className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_8rem_auto]"
                >
                  <Field label="Description" error={errors[`lines.${index}.description`]}>
                    {(control) => (
                      <Input
                        {...control}
                        value={line.description}
                        onChange={(event) =>
                          set(
                            "lines",
                            draft.lines.map((l, i) =>
                              i === index ? { ...l, description: event.target.value } : l,
                            ),
                          )
                        }
                      />
                    )}
                  </Field>
                  <Field label="Qty" error={errors[`lines.${index}.quantity`]}>
                    {(control) => (
                      <Input
                        {...control}
                        inputMode="numeric"
                        value={line.quantity}
                        onChange={(event) =>
                          set(
                            "lines",
                            draft.lines.map((l, i) =>
                              i === index ? { ...l, quantity: event.target.value } : l,
                            ),
                          )
                        }
                      />
                    )}
                  </Field>
                  <Field label="Unit price (GH₵)" error={errors[`lines.${index}.unit_price`]}>
                    {(control) => (
                      <Input
                        {...control}
                        inputMode="decimal"
                        value={line.unit_price}
                        onChange={(event) =>
                          set(
                            "lines",
                            draft.lines.map((l, i) =>
                              i === index ? { ...l, unit_price: event.target.value } : l,
                            ),
                          )
                        }
                      />
                    )}
                  </Field>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={draft.lines.length === 1 && draft.addons.length === 0}
                    onClick={() =>
                      set(
                        "lines",
                        draft.lines.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="sr-only">{`Remove line ${index + 1}`}</span>
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() =>
                  set("lines", [...draft.lines, { description: "", quantity: "1", unit_price: "" }])
                }
              >
                <Plus aria-hidden="true" /> Add a line
              </Button>
            </fieldset>

            {addons.length > 0 && (
              <fieldset className="flex min-w-0 flex-col gap-2">
                <legend className="mb-1 text-label text-ink-soft">Add-ons</legend>
                {addons.map((addon) => {
                  const chosen = draft.addons.find((row) => row.addon === addon.id);
                  return (
                    <div key={addon.id} className="flex flex-wrap items-center gap-3">
                      <Checkbox
                        className="flex-1"
                        label={`${addon.name} · ${addon.price_display}`}
                        checked={Boolean(chosen)}
                        onChange={(event) =>
                          set(
                            "addons",
                            event.target.checked
                              ? [...draft.addons, { addon: addon.id, quantity: "1" }]
                              : draft.addons.filter((row) => row.addon !== addon.id),
                          )
                        }
                      />
                      {chosen && (
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={`ci-addon-${addon.id}`}
                            className="font-sans text-caption text-muted"
                          >
                            Quantity
                          </label>
                          <Input
                            id={`ci-addon-${addon.id}`}
                            inputMode="numeric"
                            className="w-20"
                            value={chosen.quantity}
                            onChange={(event) =>
                              set(
                                "addons",
                                draft.addons.map((row) =>
                                  row.addon === addon.id
                                    ? { ...row, quantity: event.target.value }
                                    : row,
                                ),
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </fieldset>
            )}

            <Field label="Due date" required error={errors.due_on}>
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  value={draft.due_on}
                  onChange={(event) => set("due_on", event.target.value)}
                />
              )}
            </Field>
            {total !== null && (
              <p className="font-sans text-body-sm text-ink" aria-live="polite">
                Before tax and credit: <strong>{cedis(total)}</strong>
              </p>
            )}
          </>
        )}

        <Checkbox
          label="Email the invoice to the school’s billing contact now"
          checked={draft.send}
          onChange={(event) => set("send", event.target.checked)}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={create.isPending} loadingText="Creating…">
          <Plus aria-hidden="true" /> Create invoice
        </Button>
      </DialogFooter>
    </form>
  );
}

export interface CreateInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** From a school's page: the school is already chosen. */
  school?: { id: string; name: string } | null;
}

export function CreateInvoiceDialog({
  open,
  onOpenChange,
  school = null,
}: CreateInvoiceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Create invoice"
        description="The invoice number is given when it’s created. It can be voided later but never deleted."
        size="lg"
      >
        <CreateInvoiceForm presetSchool={school} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
