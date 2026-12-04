"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { longDate, stamp } from "@/lib/format";

import {
  useDeleteIncident,
  useDisciplineOptions,
  useIncident,
  useUpdateIncident,
  type DisciplineOptions,
  type Incident,
} from "./api";
import {
  actionTone,
  incidentBody,
  STATUS_TONE,
  suspensionText,
  validateIncident,
  type IncidentErrors,
  type IncidentValues,
} from "./discipline";
import { IncidentFields } from "./incident-form";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

function valuesOf(incident: Incident): IncidentValues {
  return {
    students: [],
    incident_type: incident.incident_type.id,
    occurred_on: incident.occurred_on,
    occurred_at: incident.occurred_at ?? "",
    location: incident.location,
    description: incident.description,
    action: incident.action,
    action_notes: incident.action_notes,
    suspended_from: incident.suspended_from ?? "",
    suspended_until: incident.suspended_until ?? "",
    shared_with_parents: incident.shared_with_parents,
  };
}

function Details({ incident }: { incident: Incident }) {
  const rows: [string, string][] = [
    [
      "Day",
      `${longDate(incident.occurred_on)}${incident.occurred_at ? `, ${incident.occurred_at}` : ""}`,
    ],
    ["Where", incident.location],
    ["What happened", incident.description],
    ["Action", [incident.action_label, incident.action_notes].filter(Boolean).join(" · ")],
    ["Suspension", suspensionText(incident.suspended_from, incident.suspended_until)],
    ["Follow-up", incident.follow_up],
    ["Reported by", incident.reported_by ?? ""],
  ];
  return (
    <dl className={`${card} grid gap-4 sm:grid-cols-2`}>
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className={label === "What happened" ? "sm:col-span-2" : undefined}>
            <dt className="font-sans text-caption font-bold text-muted uppercase">{label}</dt>
            <dd className="mt-1 font-sans text-body whitespace-pre-line text-ink">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function EditForm({
  incident,
  options,
  onSaved,
}: {
  incident: Incident;
  options: DisciplineOptions;
  onSaved: (text: string) => void;
}) {
  const save = useUpdateIncident(incident.id);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [values, setValues] = useState(() => valuesOf(incident));
  const [status, setStatus] = useState(incident.status);
  const [followUp, setFollowUp] = useState(incident.follow_up);
  const [errors, setErrors] = useState<IncidentErrors>({});
  const set = (next: Partial<IncidentValues>) => setValues((current) => ({ ...current, ...next }));
  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validateIncident(values, today, { needStudents: false });
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        save.mutate(
          {
            ...incidentBody(values, { manages: options.manages }),
            ...(options.manages ? { status, follow_up: followUp.trim() } : {}),
          },
          {
            onSuccess: (saved) =>
              onSaved(
                saved.parents_told_at && !incident.parents_told_at
                  ? "Saved. The family has been told."
                  : "Saved.",
              ),
          },
        );
      }}
    >
      {save.isError && (
        <Alert tone="danger" role="alert">
          {save.error instanceof ApiError ? save.error.message || FALLBACK_ERROR : FALLBACK_ERROR}
        </Alert>
      )}
      <section className={card}>
        <IncidentFields
          options={options}
          values={values}
          errors={errors}
          today={today}
          onChange={set}
        />
      </section>
      {options.manages && (
        <section className={`${card} grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]`}>
          <Field id="incident-status" label="Status">
            {(control) => (
              <NativeSelect
                {...control}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
              </NativeSelect>
            )}
          </Field>
          <Field id="incident-follow-up" label="Follow-up" optional hint="Not shown to parents.">
            {(control) => (
              <Textarea
                {...control}
                rows={3}
                maxLength={2000}
                value={followUp}
                onChange={(event) => setFollowUp(event.target.value)}
              />
            )}
          </Field>
        </section>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          Save changes
        </Button>
      </div>
    </form>
  );
}

function Loaded({ incident }: { incident: Incident }) {
  const { account } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const family = account.role.kind !== "staff";
  const options = useDisciplineOptions();
  const remove = useDeleteIncident();
  const [notice, setNotice] = useState<string | null>(
    params.get("saved") === "1" ? "The record is saved." : null,
  );
  const [deleting, setDeleting] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/discipline"
        className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> {family ? "All records" : "Discipline"}
      </Link>
      <div role="status" className={notice ? undefined : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      <div className="flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink-soft">
        <Badge tone={actionTone(incident.action)}>{incident.action_label}</Badge>
        {!family && (
          <Badge tone={STATUS_TONE[incident.status] ?? "neutral"}>
            {incident.status === "resolved" ? "Resolved" : "Open"}
          </Badge>
        )}
        {!family && (
          <span>
            {incident.shared_with_parents
              ? incident.parents_told_at
                ? `Shared with parents · told ${stamp(incident.parents_told_at)}`
                : "Shared with parents"
              : "Not shared with parents"}
          </span>
        )}
        {options.data?.manages && (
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
      {incident.can_change && options.data ? (
        <EditForm
          key={incident.id}
          incident={incident}
          options={options.data}
          onSaved={setNotice}
        />
      ) : (
        <Details incident={incident} />
      )}
      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent
          title="Delete this record?"
          description={`${incident.student.full_name} · ${incident.incident_type.name}. It’s removed from the student’s record.`}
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
                remove.mutate(incident.id, { onSuccess: () => router.push("/discipline") })
              }
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** One discipline record (/discipline/<id>), where the parents' notification links. */
export function IncidentPage({ id }: { id: string }) {
  const incident = useIncident(id);
  const data = incident.data;
  const missing = incident.error instanceof ApiError && incident.error.status === 404;
  return (
    <>
      <PageHeader
        eyebrow="Operations / Discipline"
        title={
          data ? `${data.incident_type.name} · ${data.student.full_name}` : "Discipline record"
        }
        description={
          data
            ? [data.student.class_name, longDate(data.occurred_on)].filter(Boolean).join(" · ")
            : undefined
        }
      />
      <RequiresAccess module="discipline">
        {incident.isPending ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : incident.isError ? (
          <Alert
            tone={missing ? "info" : "danger"}
            role="alert"
            title={missing ? "This record isn’t available" : "We couldn’t load it"}
          >
            {missing
              ? "It may have been deleted, or it isn’t shared with you."
              : incident.error.message}
          </Alert>
        ) : (
          <Loaded incident={incident.data} />
        )}
      </RequiresAccess>
    </>
  );
}
