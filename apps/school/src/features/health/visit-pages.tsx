"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Switch } from "@repo/ui/switch";
import { Textarea } from "@repo/ui/textarea";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { StudentPicker } from "@/features/guardians/student-picker";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { stamp } from "@/lib/format";

import { useDeleteVisit, useSaveVisit, useVisit, type Visit } from "./api";
import {
  ALWAYS_SHARED,
  localNow,
  OUTCOMES,
  outcomeTone,
  validateVisit,
  visitBody,
  visitValuesFrom,
  type VisitErrors,
  type VisitValues,
} from "./health";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const FIELDS = ["student", "visited_at", "complaint", "temperature"] as const;

function BackLink() {
  return (
    <Link
      href="/health"
      className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Health
    </Link>
  );
}

function VisitForm({ visit, onSaved }: { visit: Visit | null; onSaved: (saved: Visit) => void }) {
  const params = useSearchParams();
  const save = useSaveVisit();
  const [now] = useState(() => localNow(new Date()));
  const [values, setValues] = useState<VisitValues>(() => {
    const start = visitValuesFrom(visit, now);
    const id = params.get("student");
    return !visit && id
      ? { ...start, student: [{ id, name: params.get("name") ?? "", detail: "" }] }
      : start;
  });
  const [errors, setErrors] = useState<VisitErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const set = (next: Partial<VisitValues>) => setValues((current) => ({ ...current, ...next }));
  const serious = ALWAYS_SHARED.has(values.outcome);

  return (
    <form
      noValidate
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validateVisit(values, localNow(new Date()));
        setErrors(found);
        setProblem(null);
        if (Object.keys(found).length > 0) return;
        const body: Record<string, unknown> = visitBody(values);
        if (visit) delete body.student;
        save.mutate(
          { id: visit?.id, body },
          {
            onSuccess: onSaved,
            onError: (failure) => {
              if (!(failure instanceof ApiError)) {
                setProblem(FALLBACK_ERROR);
                return;
              }
              const fields: VisitErrors = {};
              for (const key of FIELDS) {
                const message = failure.fieldErrors[key]?.[0];
                if (message) fields[key] = message;
              }
              setErrors(fields);
              setProblem(failure.message || FALLBACK_ERROR);
            },
          },
        );
      }}
    >
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {!visit && (
        <section className={card}>
          <StudentPicker
            idPrefix="visit-student"
            label="Student"
            single
            picked={values.student}
            error={errors.student}
            onChange={(student) => set({ student })}
          />
        </section>
      )}
      <section className={`${card} flex flex-col gap-5`}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="visit-at" label="When" required error={errors.visited_at}>
            {(control) => (
              <Input
                {...control}
                type="datetime-local"
                max={now}
                value={values.visited_at}
                onChange={(event) => set({ visited_at: event.target.value })}
              />
            )}
          </Field>
          <Field
            id="visit-temperature"
            label="Temperature (°C)"
            optional
            error={errors.temperature}
          >
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                value={values.temperature}
                onChange={(event) => set({ temperature: event.target.value })}
              />
            )}
          </Field>
        </div>
        <Field id="visit-complaint" label="Complaint" required error={errors.complaint}>
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              maxLength={2000}
              value={values.complaint}
              onChange={(event) => set({ complaint: event.target.value })}
            />
          )}
        </Field>
        <Field id="visit-treatment" label="Treatment" optional>
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              maxLength={2000}
              value={values.treatment}
              onChange={(event) => set({ treatment: event.target.value })}
            />
          )}
        </Field>
        <Field id="visit-medication" label="Medication given" optional hint="Name and dose.">
          {(control) => (
            <Input
              {...control}
              maxLength={1000}
              value={values.medication}
              onChange={(event) => set({ medication: event.target.value })}
            />
          )}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="visit-outcome" label="Outcome">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.outcome}
                onChange={(event) => set({ outcome: event.target.value })}
              >
                {OUTCOMES.map((outcome) => (
                  <option key={outcome.value} value={outcome.value}>
                    {outcome.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {values.outcome === "referred" && (
            <Field id="visit-referred" label="Referred to" optional>
              {(control) => (
                <Input
                  {...control}
                  maxLength={120}
                  value={values.referred_to}
                  onChange={(event) => set({ referred_to: event.target.value })}
                />
              )}
            </Field>
          )}
        </div>
        <Checkbox
          label="A guardian was contacted"
          checked={values.guardian_contacted}
          onChange={(event) => set({ guardian_contacted: event.target.checked })}
        />
        <Field id="visit-notes" label="Notes" optional hint="Only the nurse and admins see these.">
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              maxLength={2000}
              value={values.notes}
              onChange={(event) => set({ notes: event.target.value })}
            />
          )}
        </Field>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
          <div className="font-sans">
            <p className="text-body font-bold text-ink">Share with parents</p>
            <p className="text-body-sm text-ink-soft">
              {serious
                ? "Always shared when sent home or referred: the family is told, by SMS if they don’t use the app."
                : "Parents see when and why, and what happened; not the treatment or notes."}
            </p>
          </div>
          <Switch
            label="Share with parents"
            checked={serious || values.shared_with_parents}
            disabled={serious}
            onCheckedChange={(checked) => set({ shared_with_parents: checked })}
          />
        </div>
      </section>
      <div className="flex flex-wrap justify-end gap-3">
        <Button asChild variant="ghost">
          <Link href="/health">Cancel</Link>
        </Button>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          {visit ? "Save changes" : "Save visit"}
        </Button>
      </div>
    </form>
  );
}

/** Record a sick-bay visit (/health/visits/new?student=<id>&name=<name>). */
export function NewVisitPage() {
  const router = useRouter();
  return (
    <>
      <PageHeader eyebrow="Operations / Health" title="Record a sick-bay visit" />
      <RequiresAccess module="health" action="create">
        <div className="flex flex-col gap-5">
          <BackLink />
          <VisitForm
            visit={null}
            onSaved={(saved) => router.push(`/health/visits/${saved.id}?saved=1`)}
          />
        </div>
      </RequiresAccess>
    </>
  );
}

function VisitDetails({ visit }: { visit: Visit }) {
  const rows: [string, string][] = [
    ["Complaint", visit.complaint],
    ["Temperature", visit.temperature ? `${visit.temperature} °C` : ""],
    ["Treatment", visit.treatment ?? ""],
    ["Medication", visit.medication ?? ""],
    ["Referred to", visit.referred_to],
    ["Guardian contacted", visit.guardian_contacted ? "Yes" : ""],
    ["Notes", visit.notes ?? ""],
    ["Recorded by", visit.recorded_by ?? ""],
  ];
  return (
    <dl className={`${card} grid gap-4 sm:grid-cols-2`}>
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt className="font-sans text-caption font-bold text-muted uppercase">{label}</dt>
            <dd className="mt-1 font-sans text-body whitespace-pre-line text-ink">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

/** One visit (/health/visits/<id>), where the parents' notification links. */
export function VisitPage({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const visit = useVisit(id);
  const remove = useDeleteVisit();
  const [notice, setNotice] = useState<string | null>(
    params.get("saved") === "1" ? "The visit is saved." : null,
  );
  const [deleting, setDeleting] = useState(false);
  const data = visit.data;
  const missing = visit.error instanceof ApiError && visit.error.status === 404;
  return (
    <>
      <PageHeader
        eyebrow="Operations / Health"
        title={data ? `Sick-bay visit · ${data.student.full_name}` : "Sick-bay visit"}
        description={
          data
            ? [data.student.class_name, stamp(data.visited_at)].filter(Boolean).join(" · ")
            : undefined
        }
      />
      <RequiresAccess module="health">
        <div className="flex flex-col gap-5">
          <BackLink />
          {visit.isPending ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : visit.isError ? (
            <Alert
              tone={missing ? "info" : "danger"}
              role="alert"
              title={missing ? "This visit isn’t available" : "We couldn’t load it"}
            >
              {missing
                ? "It may have been deleted, or it isn’t shared with you."
                : visit.error.message}
            </Alert>
          ) : (
            <>
              <div role="status" className={notice ? undefined : "sr-only"}>
                {notice && <Alert tone="success">{notice}</Alert>}
              </div>
              <div className="flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink-soft">
                <Badge tone={outcomeTone(visit.data.outcome)}>{visit.data.outcome_label}</Badge>
                <span>
                  {visit.data.shared_with_parents
                    ? visit.data.parents_told_at
                      ? `Shared with parents · told ${stamp(visit.data.parents_told_at)}`
                      : "Shared with parents"
                    : "Not shared with parents"}
                </span>
                {visit.data.can_change && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ms-auto text-danger-ink"
                    onClick={() => setDeleting(true)}
                  >
                    <Trash2 aria-hidden="true" /> Delete
                  </Button>
                )}
              </div>
              {visit.data.can_change ? (
                <VisitForm
                  key={visit.data.id}
                  visit={visit.data}
                  onSaved={(saved) =>
                    setNotice(
                      saved.parents_told_at && !visit.data.parents_told_at
                        ? "Saved. The family has been told."
                        : "Saved.",
                    )
                  }
                />
              ) : (
                <VisitDetails visit={visit.data} />
              )}
              <Dialog open={deleting} onOpenChange={setDeleting}>
                <DialogContent
                  title="Delete this visit?"
                  description={`${visit.data.student.full_name} · ${stamp(visit.data.visited_at)}.`}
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
                        remove.mutate(visit.data.id, { onSuccess: () => router.push("/health") })
                      }
                    >
                      Delete
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </RequiresAccess>
    </>
  );
}
