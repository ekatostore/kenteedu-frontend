"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useLevels, type Levels } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis } from "@/lib/format";

import { useFeeTerms, useSaveStructure, useStructure, type FeeTerms, type Structure } from "./api";
import { FeesFrame } from "./fees-frame";
import {
  blankItem,
  fromPesewas,
  lockedChanges,
  optionalOnly,
  requiredTotal,
  structureBody,
  structureValuesFrom,
  validateStructure,
  WHO_PAYS,
  type ItemValues,
  type StructureErrors,
  type StructureValues,
} from "./fees";

const card =
  "grid gap-6 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6 lg:grid-cols-[18rem_minmax(0,1fr)]";
const bar =
  "sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end";

function Intro({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="font-display text-title text-ink">{title}</h2>
      <p className="mt-1 font-sans text-body-sm text-ink-soft">{text}</p>
    </div>
  );
}

function StructureForm({
  structure,
  levels,
  terms,
  term,
}: {
  structure: Structure | null;
  levels: Levels["levels"];
  terms: FeeTerms;
  term: string;
}) {
  const router = useRouter();
  const save = useSaveStructure();
  const { account } = useSession();
  const [values, setValues] = useState<StructureValues>(() =>
    structureValuesFrom(structure, term || terms.current || ""),
  );
  // Multi-Campus: a structure for one campus, or every campus (limited staff: theirs).
  const campusChoices = account.campuses?.choices ?? [];
  const [campus, setCampus] = useState(
    () =>
      structure?.campus?.id ??
      (account.campuses?.limited && campusChoices.length === 1 ? (campusChoices[0]?.id ?? "") : ""),
  );
  const [errors, setErrors] = useState<StructureErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const locked = lockedChanges(structure);
  const set = (next: Partial<StructureValues>) => setValues((current) => ({ ...current, ...next }));
  const setItem = (key: string, next: Partial<ItemValues>) =>
    set({ items: values.items.map((item) => (item.key === key ? { ...item, ...next } : item)) });
  const groups = [
    ...new Map(levels.map((level) => [level.group, level.group_label || level.group])).entries(),
  ];

  function submit(status: "draft" | "active") {
    const found = validateStructure(values);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    const full = structureBody(values, status);
    const body: Record<string, unknown> = locked
      ? {
          name: full.name,
          due_on: full.due_on,
          status,
          allow_part_payments: full.allow_part_payments,
          max_instalments: full.max_instalments,
          late_fee: full.late_fee,
          sibling_discount: full.sibling_discount,
        }
      : { ...full, ...(campusChoices.length > 0 ? { campus: campus || null } : {}) };
    save.mutate(
      { id: structure?.id, body },
      {
        onSuccess: (saved) => router.push(`/fees/structures?term=${saved.term.id}`),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) {
            setProblem(FALLBACK_ERROR);
            return;
          }
          const fields: StructureErrors = {};
          for (const key of [
            "name",
            "levels",
            "due_on",
            "max_instalments",
            "late_fee",
            "items",
          ] as const) {
            const message = failure.fieldErrors[key]?.[0];
            if (message) fields[key] = message;
          }
          setErrors(fields);
          setProblem(Object.keys(fields).length > 0 ? null : failure.message || FALLBACK_ERROR);
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {locked && (
        <Alert tone="info" title="Invoices have been made from this fee structure">
          Its levels, term and fee items stay as they are. Change the due date, name or payment
          rules here, or copy it for next term.
        </Alert>
      )}
      <section aria-labelledby="applies-heading" className={card}>
        <div id="applies-heading">
          <Intro
            title="Applies to"
            text="One structure per group of levels each term. Copy last term’s from the fee structure list."
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="structure-name" label="Name" required error={errors.name}>
            {(props) => (
              <Input
                {...props}
                maxLength={80}
                value={values.name}
                onChange={(event) => set({ name: event.target.value })}
              />
            )}
          </Field>
          {campusChoices.length > 0 && (
            <Field
              id="structure-campus"
              label="Campus"
              hint="A level has one active structure per campus each term."
            >
              {(props) => (
                <NativeSelect
                  {...props}
                  disabled={locked}
                  value={campus}
                  onChange={(event) => setCampus(event.target.value)}
                >
                  {!account.campuses?.limited && <option value="">Every campus</option>}
                  {campusChoices.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field id="structure-term" label="Term" required>
            {(props) => (
              <NativeSelect
                {...props}
                disabled={locked}
                value={values.term}
                onChange={(event) => set({ term: event.target.value })}
              >
                {terms.results.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            id="structure-due"
            label="Due date"
            optional
            error={errors.due_on}
            hint="Invoices are due on this day; late fees start after it."
          >
            {(props) => (
              <Input
                {...props}
                type="date"
                value={values.due_on}
                onChange={(event) => set({ due_on: event.target.value })}
              />
            )}
          </Field>
          <FieldSet legend="Grade levels" required error={errors.levels} className="md:col-span-2">
            <div className="flex flex-col gap-3">
              {groups.map(([group, label]) => (
                <div key={group} className="flex flex-col gap-1">
                  <p className="font-sans text-caption font-bold text-muted">{label}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1">
                    {levels
                      .filter((level) => level.group === group)
                      .map((level) => (
                        <Checkbox
                          key={level.id}
                          disabled={locked}
                          checked={values.levels.includes(level.id)}
                          onChange={(event) =>
                            set({
                              levels: event.target.checked
                                ? [...values.levels, level.id]
                                : values.levels.filter((item) => item !== level.id),
                            })
                          }
                          label={level.name}
                        />
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </FieldSet>
        </div>
      </section>

      <section aria-labelledby="items-heading" className={card}>
        <div id="items-heading">
          <Intro
            title="Fee items"
            text="Optional items are only billed to students who opt in, or who ride the school bus."
          />
        </div>
        <div className="flex flex-col gap-3">
          {errors.items && (
            <Alert tone="danger" role="alert">
              {errors.items}
            </Alert>
          )}
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left font-sans">
              <caption className="sr-only">Fee items</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  <th scope="col" className="px-3 py-3 font-bold">
                    Fee item
                  </th>
                  <th scope="col" className="px-3 py-3 text-right font-bold">
                    Amount (GH₵)
                  </th>
                  <th scope="col" className="px-3 py-3 font-bold">
                    Required
                  </th>
                  <th scope="col" className="px-3 py-3 font-bold">
                    Who pays
                  </th>
                  <th scope="col" className="px-3 py-3 font-bold">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {values.items.map((item, index) => {
                  const row = errors.rows?.[item.key] ?? {};
                  const label = item.name.trim() || `Item ${index + 1}`;
                  const optional = optionalOnly(item.who_pays);
                  return (
                    <tr key={item.key} className="border-b border-line align-top last:border-0">
                      <td className="px-3 py-2">
                        <Input
                          aria-label={`Fee item ${index + 1}`}
                          aria-invalid={row.name ? true : undefined}
                          disabled={locked}
                          maxLength={80}
                          value={item.name}
                          onChange={(event) => setItem(item.key, { name: event.target.value })}
                        />
                        {row.name && (
                          <p className="mt-1 text-caption text-danger-ink">{row.name}</p>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          aria-label={`Amount for ${label}`}
                          aria-invalid={row.amount ? true : undefined}
                          inputMode="decimal"
                          disabled={locked}
                          className="w-32 text-right"
                          value={item.amount}
                          onChange={(event) => setItem(item.key, { amount: event.target.value })}
                        />
                        {row.amount && (
                          <p className="mt-1 text-caption text-danger-ink">{row.amount}</p>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <NativeSelect
                          aria-label={`Required: ${label}`}
                          disabled={locked || optional}
                          className="w-36"
                          value={optional || !item.required ? "optional" : "required"}
                          onChange={(event) =>
                            setItem(item.key, { required: event.target.value === "required" })
                          }
                        >
                          <option value="required">Required</option>
                          <option value="optional">Optional</option>
                        </NativeSelect>
                      </td>
                      <td className="px-3 py-2">
                        <NativeSelect
                          aria-label={`Who pays: ${label}`}
                          disabled={locked}
                          className="w-48"
                          value={item.who_pays}
                          onChange={(event) => setItem(item.key, { who_pays: event.target.value })}
                        >
                          {WHO_PAYS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </NativeSelect>
                      </td>
                      <td className="px-3 py-2 text-right">
                        {!locked && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-danger-ink"
                            disabled={values.items.length === 1}
                            onClick={() =>
                              set({ items: values.items.filter((other) => other.key !== item.key) })
                            }
                          >
                            <Trash2 aria-hidden="true" />
                            <span className="sr-only">{`Remove ${label}`}</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!locked && (
              <Button
                variant="outline"
                onClick={() => set({ items: [...values.items, blankItem()] })}
              >
                <Plus aria-hidden="true" /> Add fee item
              </Button>
            )}
            <p className="ms-auto font-sans text-body-sm text-ink-soft">
              Required total per student:{" "}
              <span className="font-display text-title font-bold text-ink">
                {cedis(fromPesewas(requiredTotal(values.items)))}
              </span>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="rules-heading" className={card}>
        <div id="rules-heading">
          <Intro title="Payment rules" text="How families can pay." />
        </div>
        <div className="flex flex-col gap-4">
          <Checkbox
            checked={values.allow_part_payments}
            onChange={(event) => set({ allow_part_payments: event.target.checked })}
            label="Allow part payments"
            description="Untick to take the full balance in one payment."
          />
          <div className="flex flex-wrap items-start gap-3">
            <Checkbox
              checked={values.instalments}
              onChange={(event) => set({ instalments: event.target.checked })}
              label="Allow a payment plan of up to"
            />
            {values.instalments && (
              <Field
                id="structure-instalments"
                label="Instalments"
                error={errors.max_instalments}
                className="w-32"
              >
                {(props) => (
                  <Input
                    {...props}
                    type="number"
                    min={1}
                    max={12}
                    value={values.max_instalments}
                    onChange={(event) => set({ max_instalments: event.target.value })}
                  />
                )}
              </Field>
            )}
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <Checkbox
              checked={values.late}
              onChange={(event) => set({ late: event.target.checked })}
              label="Add a late fee after the due date"
            />
            {values.late && (
              <Field
                id="structure-late-fee"
                label="Late fee (GH₵)"
                error={errors.late_fee}
                className="w-40"
              >
                {(props) => (
                  <Input
                    {...props}
                    inputMode="decimal"
                    value={values.late_fee}
                    onChange={(event) => set({ late_fee: event.target.value })}
                  />
                )}
              </Field>
            )}
          </div>
          <Checkbox
            checked={values.sibling_discount}
            onChange={(event) => set({ sibling_discount: event.target.checked })}
            label="Give the sibling discount"
            description="Younger brothers and sisters get the school’s sibling discount, when it’s on."
          />
        </div>
      </section>

      <div className={bar}>
        <Button asChild variant="ghost">
          <Link href={`/fees/structures${structure ? `?term=${structure.term.id}` : ""}`}>
            Cancel
          </Link>
        </Button>
        <Button
          variant="outline"
          loading={save.isPending}
          loadingText="Saving…"
          onClick={() => submit("draft")}
        >
          Save as draft
        </Button>
        <Button loading={save.isPending} loadingText="Saving…" onClick={() => submit("active")}>
          <Check aria-hidden="true" /> Save fee structure
        </Button>
      </div>
    </div>
  );
}

/** New or changed fee structure (08/11). "Save fee structure" makes it active. */
export function StructureFormPage({ id = "" }: { id?: string }) {
  const { can } = useSession();
  const params = useSearchParams();
  const structure = useStructure(id);
  const levels = useLevels(can("classes"));
  const terms = useFeeTerms();
  const data = structure.data;
  return (
    <FeesFrame
      tab={null}
      eyebrow="Operations / Fees & payments / Fee structure"
      title={id ? "Edit fee structure" : "New fee structure"}
      description={
        data
          ? [data.levels.map((level) => level.name).join(", "), data.term.name]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
    >
      {(id && structure.isPending) || levels.isLoading || terms.isPending ? (
        <Skeleton className="h-[40rem] rounded-2xl" />
      ) : id && structure.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t open this fee structure">
          {structure.error.message}
        </Alert>
      ) : levels.isError || terms.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t open the form">
          {(levels.error ?? terms.error)?.message ?? FALLBACK_ERROR}
        </Alert>
      ) : (
        <StructureForm
          key={id || "new"}
          structure={data ?? null}
          levels={levels.data?.levels ?? []}
          terms={terms.data ?? { current: null, results: [] }}
          term={params.get("term") ?? ""}
        />
      )}
    </FeesFrame>
  );
}
