"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, CircleAlert, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useLevels } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  emptyBand,
  levelsLabel,
  scaleBody,
  scaleProblems,
  scaleValuesFrom,
  scaleValuesFromPreset,
  WEIGHTS,
  type BandValues,
  type ScaleValues,
} from "./academic";
import { AcademicFrame } from "./academic-frame";
import {
  useDeleteScale,
  usePresets,
  useSaveScale,
  useScales,
  type Presets,
  type Scale,
} from "./api";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-2 py-3 font-bold";

function BandRow({
  band,
  index,
  disabled,
  canRemove,
  onChange,
  onRemove,
}: {
  band: BandValues;
  index: number;
  disabled: boolean;
  canRemove: boolean;
  onChange: (band: BandValues) => void;
  onRemove: () => void;
}) {
  const name = band.grade.trim() || `row ${index + 1}`;
  const cell = (field: keyof BandValues, label: string, className: string, numeric = false) => (
    <td className="px-2 py-2">
      <label htmlFor={`band-${index}-${field}`} className="sr-only">
        {label}
      </label>
      <Input
        id={`band-${index}-${field}`}
        className={className}
        inputMode={numeric ? "numeric" : undefined}
        value={band[field]}
        disabled={disabled}
        onChange={(event) => onChange({ ...band, [field]: event.target.value })}
      />
    </td>
  );
  return (
    <tr className="border-b border-line last:border-0">
      {cell("grade", `Grade label, row ${index + 1}`, "w-20 text-center font-bold")}
      {cell("low", `Lowest score for grade ${name}`, "w-24", true)}
      {cell("high", `Highest score for grade ${name}`, "w-24", true)}
      {cell("interpretation", `Interpretation of grade ${name}`, "min-w-36")}
      {cell("remark", `Remark on report for grade ${name}`, "min-w-36")}
      <td className="px-2 py-2 text-right">
        {!disabled && canRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="text-danger"
            aria-label={`Remove grade ${name}`}
            onClick={onRemove}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        )}
      </td>
    </tr>
  );
}

function ScaleEditor({
  scale,
  initial,
  presets,
  others,
  onSaved,
  onDeleted,
}: {
  scale: Scale | null;
  initial: ScaleValues;
  presets: Presets;
  others: Scale[];
  onSaved: (scale: Scale) => void;
  onDeleted: () => void;
}) {
  const { can } = useSession();
  const canEdit = can("academic_setup", "edit");
  const levels = useLevels(can("classes"));
  const save = useSaveScale();
  const remove = useDeleteScale();
  const [values, setValues] = useState(initial);
  const [shown, setShown] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const problems = scaleProblems(values);

  const levelOwner = new Map<string, string>();
  for (const other of others) {
    if (other.id === scale?.id) continue;
    for (const level of other.levels) levelOwner.set(level.id, other.name);
  }

  function setWeight(field: "class_score_weight" | "exam_weight", value: number) {
    const other = field === "class_score_weight" ? "exam_weight" : "class_score_weight";
    setValues((current) => ({ ...current, [field]: value, [other]: 100 - value }));
  }

  function submit() {
    setShown(true);
    if (problems.length > 0) return;
    save.mutate({ id: scale?.id, ...scaleBody(values) }, { onSuccess: onSaved });
  }

  const nameError = save.error instanceof ApiError ? save.error.fieldErrors.name?.[0] : undefined;

  return (
    <section aria-labelledby="edit-scale" className={cn(card, "flex flex-col gap-5")}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="edit-scale" className="font-display text-title text-ink">
          {scale ? (canEdit ? "Edit scale" : scale.name) : "New scale"}
        </h2>
        {values.is_default && <Badge tone="success">Default</Badge>}
      </div>
      {save.isError && !nameError && (
        <Alert tone="danger" role="alert">
          {save.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <Field id="scale-name" label="Scale name" required error={nameError}>
        {(control) => (
          <Input
            {...control}
            maxLength={60}
            value={values.name}
            disabled={!canEdit}
            onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
          />
        )}
      </Field>

      {levels.data && levels.data.levels.length > 0 && (
        <FieldSet
          legend="Applies to"
          hint="Each grade level uses one scale. Levels without one use the default scale."
        >
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {levels.data.levels.map((level) => {
              const owner = levelOwner.get(level.id);
              const checked = values.levels.includes(level.id);
              return (
                <Checkbox
                  key={level.id}
                  checked={checked}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      levels: event.target.checked
                        ? [...current.levels, level.id]
                        : current.levels.filter((id) => id !== level.id),
                    }))
                  }
                  label={level.name}
                  description={owner && !checked ? `Now on ${owner}` : undefined}
                />
              );
            })}
          </div>
        </FieldSet>
      )}

      <div className="relative -mx-2 overflow-x-auto">
        <table className="w-full min-w-[44rem] border-collapse text-left font-sans">
          <caption className="sr-only">Grades and the scores they cover</caption>
          <thead>
            <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
              {["Grade", "From", "To", "Interpretation", "Remark on report"].map((name) => (
                <th key={name} scope="col" className={th}>
                  {name}
                </th>
              ))}
              <th scope="col" className={th}>
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {values.bands.map((band, index) => (
              <BandRow
                key={index}
                band={band}
                index={index}
                disabled={!canEdit}
                canRemove={values.bands.length > 1}
                onChange={(next) =>
                  setValues((current) => ({
                    ...current,
                    bands: current.bands.map((item, i) => (i === index ? next : item)),
                  }))
                }
                onRemove={() =>
                  setValues((current) => ({
                    ...current,
                    bands: current.bands.filter((_, i) => i !== index),
                  }))
                }
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-start gap-3">
        {canEdit && values.bands.length < 20 && (
          <Button
            variant="outline"
            onClick={() =>
              setValues((current) => ({ ...current, bands: [...current.bands, emptyBand()] }))
            }
          >
            <Plus aria-hidden="true" /> Add grade
          </Button>
        )}
        <div className="ms-auto" role="status">
          {problems.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-success-soft px-4 py-2 font-sans text-body-sm text-success-ink">
              <Check aria-hidden="true" className="size-4" /> Ranges cover 0 – 100 with no gaps.
            </p>
          ) : (
            <div
              className={cn(
                "flex items-start gap-2 rounded-xl px-4 py-2 font-sans text-body-sm",
                shown ? "bg-danger-soft text-danger-ink" : "bg-warning-soft text-warning-ink",
              )}
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <ul>
                {problems.slice(0, 3).map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field id="scale-class-weight" label="Class score weight">
          {(control) => (
            <NativeSelect
              {...control}
              value={values.class_score_weight}
              disabled={!canEdit}
              onChange={(event) => setWeight("class_score_weight", Number(event.target.value))}
            >
              {WEIGHTS.map((weight) => (
                <option key={weight} value={weight}>{`${weight}%`}</option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id="scale-exam-weight" label="Exam weight">
          {(control) => (
            <NativeSelect
              {...control}
              value={values.exam_weight}
              disabled={!canEdit}
              onChange={(event) => setWeight("exam_weight", Number(event.target.value))}
            >
              {WEIGHTS.map((weight) => (
                <option key={weight} value={weight}>{`${weight}%`}</option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id="scale-rounding" label="Rounding">
          {(control) => (
            <NativeSelect
              {...control}
              value={values.rounding}
              disabled={!canEdit}
              onChange={(event) =>
                setValues((current) => ({ ...current, rounding: event.target.value }))
              }
            >
              {presets.rounding.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      <Checkbox
        checked={values.is_default}
        disabled={!canEdit || Boolean(scale?.is_default)}
        onChange={(event) =>
          setValues((current) => ({ ...current, is_default: event.target.checked }))
        }
        label="Default scale"
        description={
          scale?.is_default
            ? "Make another scale the default to change this."
            : "Used for every grade level that doesn’t have its own scale."
        }
      />

      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          {scale && !scale.is_default && (
            <Button variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden="true" /> Delete scale
            </Button>
          )}
          <Button
            className="ms-auto"
            loading={save.isPending}
            loadingText="Saving…"
            onClick={submit}
          >
            <Check aria-hidden="true" /> Save scale
          </Button>
        </div>
      )}

      {scale && (
        <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <DialogContent
            title={`Delete ${scale.name}?`}
            description="Grade levels that used it switch to the default scale. Report cards already published keep their grades."
          >
            <DialogBody>
              {remove.isError && (
                <Alert tone="danger" role="alert">
                  {remove.error.message || FALLBACK_ERROR}
                </Alert>
              )}
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
              <Button
                variant="danger"
                loading={remove.isPending}
                loadingText="Deleting…"
                onClick={() =>
                  remove.mutate(scale.id, {
                    onSuccess: () => {
                      setConfirmDelete(false);
                      onDeleted();
                    },
                  })
                }
              >
                Delete scale
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

function NewScaleDialog({
  open,
  presets,
  onOpenChange,
  onChoose,
}: {
  open: boolean;
  presets: Presets;
  onOpenChange: (open: boolean) => void;
  onChoose: (template: string) => void;
}) {
  const [template, setTemplate] = useState(presets.presets[0]?.template ?? "");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="New scale"
        description="Start from a preset, then change the grades and weights."
      >
        <DialogBody>
          <Field id="new-scale-preset" label="Start from">
            {(control) => (
              <NativeSelect
                {...control}
                value={template}
                onChange={(event) => setTemplate(event.target.value)}
              >
                {presets.presets.map((preset) => (
                  <option key={preset.template} value={preset.template}>
                    {preset.name}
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
          <Button onClick={() => onChoose(template)}>Continue</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Grading({
  creating,
  onCreatingChange,
}: {
  creating: boolean;
  onCreatingChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const scales = useScales();
  const presets = usePresets();
  const [draft, setDraft] = useState<ScaleValues | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (scales.isPending || presets.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (scales.isError || presets.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the grading scales">
        {scales.error?.message ?? presets.error?.message}
      </Alert>
    );
  }
  const list = scales.data;
  const wanted = params.get("scale");
  const selected = draft
    ? null
    : (list.find((scale) => scale.id === wanted) ??
      list.find((scale) => scale.is_default) ??
      list[0] ??
      null);
  const show = (id: string) => router.replace(`${pathname}?scale=${id}`, { scroll: false });

  return (
    <div className="flex flex-col gap-6">
      <div role="status" className={message ? "" : "sr-only"}>
        {message && <Alert tone="success">{message}</Alert>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <nav aria-labelledby="scales-heading" className={cn(card, "self-start")}>
          <h2 id="scales-heading" className="font-display text-title text-ink">
            Scales
          </h2>
          <ul className="mt-4 flex flex-col gap-1">
            {draft && (
              <li>
                <span
                  aria-current="page"
                  className="block rounded-xl bg-accent-soft px-4 py-3 font-sans"
                >
                  <span className="block text-body-sm font-bold text-ink">
                    {draft.name || "New scale"}
                  </span>
                  <span className="block text-caption text-muted">Not saved yet</span>
                </span>
              </li>
            )}
            {list.map((scale) => (
              <li key={scale.id}>
                <Link
                  href={`${pathname}?scale=${scale.id}`}
                  scroll={false}
                  aria-current={selected?.id === scale.id ? "page" : undefined}
                  onClick={() => {
                    setDraft(null);
                    setMessage(null);
                  }}
                  className={cn(
                    "hover-tint block rounded-xl px-4 py-3 font-sans",
                    selected?.id === scale.id && "bg-accent-soft",
                  )}
                >
                  <span className="block text-body-sm font-bold text-ink">
                    {scale.name}
                    {scale.is_default && <span className="font-normal text-muted"> · default</span>}
                  </span>
                  <span className="block text-caption text-muted">
                    {levelsLabel(scale.levels.map((level) => level.name))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {draft ? (
          <ScaleEditor
            key="new"
            scale={null}
            initial={draft}
            presets={presets.data}
            others={list}
            onSaved={(saved) => {
              setDraft(null);
              setMessage(`${saved.name} is saved.`);
              show(saved.id);
            }}
            onDeleted={() => setDraft(null)}
          />
        ) : selected ? (
          <ScaleEditor
            key={selected.id}
            scale={selected}
            initial={scaleValuesFrom(selected)}
            presets={presets.data}
            others={list}
            onSaved={(saved) => setMessage(`${saved.name} is saved.`)}
            onDeleted={() => {
              setMessage(`${selected.name} is deleted.`);
              router.replace(pathname, { scroll: false });
            }}
          />
        ) : (
          <p className={cn(card, "font-sans text-body-sm text-muted")}>
            No grading scales yet. Start one from a preset.
          </p>
        )}
      </div>
      <NewScaleDialog
        open={creating}
        presets={presets.data}
        onOpenChange={onCreatingChange}
        onChoose={(template) => {
          const preset = presets.data.presets.find((item) => item.template === template);
          if (preset) {
            setMessage(null);
            setDraft(
              scaleValuesFromPreset(
                preset,
                list.map((scale) => scale.name),
              ),
            );
          }
          onCreatingChange(false);
        }}
      />
    </div>
  );
}

/** Academic setup → Grading scales (06/15). */
export function GradingPage() {
  const { can } = useSession();
  const [creating, setCreating] = useState(false);
  return (
    <AcademicFrame
      tab="grading"
      title="Grading scales"
      eyebrow="Administration / Academic setup / Grading scales"
      description="Used to turn scores into grades on report cards"
      actions={
        can("academic_setup", "edit") ? (
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" /> New scale
          </Button>
        ) : undefined
      }
    >
      <Grading creating={creating} onCreatingChange={setCreating} />
    </AcademicFrame>
  );
}
