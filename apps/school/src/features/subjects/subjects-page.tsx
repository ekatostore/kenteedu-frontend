"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Ellipsis, Pencil, Plus, Search, Trash2, TriangleAlert, Upload } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useDepartments } from "@/features/academic-setup/api";
import { useSession } from "@/features/auth/session";
import { useClasses, useLevels } from "@/features/classes/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { count } from "@/lib/format";

import {
  useAssignments,
  useSaveAssignments,
  useSubjects,
  useTeacherOptions,
  type Assignments,
  type Subject,
  type TeacherOption,
} from "./api";
import { DeleteSubjectDialog, SubjectDialog, TemplateDialog } from "./subject-dialogs";
import {
  attentionLine,
  changedAssignments,
  draftOf,
  filterSubjects,
  KINDS,
  levelRange,
  periodsProblem,
  type AssignmentDraft,
} from "./subjects";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

function Catalogue({
  subjects,
  levelOrder,
  onEdit,
  onDelete,
}: {
  subjects: Subject[];
  levelOrder: string[];
  onEdit: (subject: Subject) => void;
  onDelete: (subject: Subject) => void;
}) {
  const { can } = useSession();
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const shown = filterSubjects(subjects, q, department);
  const departments = new Map<string, string>();
  for (const subject of subjects)
    if (subject.department) departments.set(subject.department.id, subject.department.name);
  const canEdit = can("subjects", "edit");
  const canDelete = can("subjects", "delete");

  return (
    <section aria-labelledby="catalogue-heading" className={cn(card, "flex flex-col gap-5")}>
      <h2 id="catalogue-heading" className="font-display text-title text-ink">
        Subject catalogue
      </h2>
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <label htmlFor="subject-search" className="sr-only">
            Search subjects
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="subject-search"
            type="search"
            className="ps-11"
            placeholder="Search subjects"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        {departments.size > 0 && (
          <div className="flex flex-col gap-1">
            <label htmlFor="subject-department-filter" className="font-sans text-label text-muted">
              Department
            </label>
            <NativeSelect
              id="subject-department-filter"
              className="w-auto min-w-40"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            >
              <option value="">All</option>
              {[...departments].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              <option value="none">No department</option>
            </NativeSelect>
          </div>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="py-6 text-center font-sans text-body-sm text-muted">
          {subjects.length === 0
            ? "No subjects yet. Add one, or import a standard list."
            : "No subject matches."}
        </p>
      ) : (
        <div className="relative -mx-3 overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-left font-sans">
            <caption className="sr-only">Subjects</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                {["Code", "Subject", "Department", "Levels", "Type"].map((name) => (
                  <th key={name} scope="col" className={th}>
                    {name}
                  </th>
                ))}
                <th scope="col" className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((subject) => (
                <tr key={subject.id} className="border-b border-line last:border-0">
                  <td className={`${td} text-ink-soft`}>{subject.code}</td>
                  <th scope="row" className={`${td} font-bold`}>
                    {subject.name}
                    {subject.unassigned > 0 && (
                      <span className="block text-caption font-normal text-danger">
                        {`${count(subject.unassigned)} of ${count(subject.classes)} classes without a teacher`}
                      </span>
                    )}
                  </th>
                  <td className={`${td} text-ink-soft`}>{subject.department?.name ?? "—"}</td>
                  <td className={`${td} text-ink-soft`}>
                    {levelRange(subject.levels, levelOrder)}
                  </td>
                  <td className={td}>
                    <Badge tone={subject.kind === "elective" ? "info" : "success"}>
                      {KINDS.find((kind) => kind.value === subject.kind)?.label ?? subject.kind}
                    </Badge>
                  </td>
                  <td className={`${td} text-right`}>
                    {(canEdit || canDelete) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
                          <Ellipsis aria-hidden="true" className="size-5" />
                          <span className="sr-only">{`Actions for ${subject.name}`}</span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          {canEdit && (
                            <DropdownMenuItem onSelect={() => onEdit(subject)}>
                              <Pencil aria-hidden="true" /> Edit
                            </DropdownMenuItem>
                          )}
                          {canDelete && (
                            <DropdownMenuItem tone="danger" onSelect={() => onDelete(subject)}>
                              <Trash2 aria-hidden="true" /> Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AssignmentTable({
  data,
  teachers,
  onSaved,
}: {
  data: Assignments;
  teachers: TeacherOption[];
  onSaved: (message: string) => void;
}) {
  const { can } = useSession();
  const save = useSaveAssignments();
  const canEdit = can("subjects", "edit");
  const rows = data.results;
  const [drafts, setDrafts] = useState<Record<number, AssignmentDraft>>(() =>
    Object.fromEntries(rows.map((row) => [row.id, draftOf(row)])),
  );
  const away = new Set(
    teachers
      .filter((teacher) => teacher.status && teacher.status !== "active")
      .map((teacher) => teacher.id),
  );
  for (const row of rows)
    if (row.teacher && row.teacher.status && row.teacher.status !== "active")
      away.add(row.teacher.id);
  const attention = attentionLine(rows, drafts, away);
  const changes = changedAssignments(rows, drafts);
  const badPeriods = rows.some((row) => periodsProblem(drafts[row.id]?.periods ?? "") !== null);
  const total = rows.reduce((sum, row) => sum + (Number(drafts[row.id]?.periods) || 0), 0);

  const set = (id: number, next: Partial<AssignmentDraft>) =>
    setDrafts((current) => ({
      ...current,
      [id]: { ...(current[id] ?? { teacher: "", periods: "0" }), ...next },
    }));

  return (
    <div className="flex flex-col gap-4">
      <p className="font-sans text-body-sm text-muted">{`${count(total)} periods per week`}</p>
      {attention && (
        <Alert tone="danger">
          <span className="flex items-start gap-2">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {attention}
          </span>
        </Alert>
      )}
      {rows.length === 0 ? (
        <p className="py-6 text-center font-sans text-body-sm text-muted">
          No subjects are taught at this class’s level yet. Choose the levels on each subject.
        </p>
      ) : (
        <div className="relative -mx-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left font-sans">
            <caption className="sr-only">Who teaches each subject</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                <th scope="col" className={th}>
                  Subject
                </th>
                <th scope="col" className={th}>
                  Teacher
                </th>
                <th scope="col" className={`${th} text-right`}>
                  Periods / week
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const draft = drafts[row.id] ?? draftOf(row);
                const flagged = !draft.teacher || away.has(draft.teacher);
                const known = teachers.some((teacher) => teacher.id === draft.teacher);
                return (
                  <tr key={row.id} className="border-b border-line last:border-0">
                    <th scope="row" className={`${td} font-bold`}>
                      {row.subject.name}
                    </th>
                    <td className={td}>
                      <label htmlFor={`teacher-${row.id}`} className="sr-only">
                        {`Teacher for ${row.subject.name}`}
                      </label>
                      <NativeSelect
                        id={`teacher-${row.id}`}
                        value={draft.teacher}
                        disabled={!canEdit}
                        aria-invalid={flagged ? true : undefined}
                        className={flagged ? "border-danger" : undefined}
                        onChange={(event) => set(row.id, { teacher: event.target.value })}
                      >
                        <option value="">Not assigned</option>
                        {!known && row.teacher && row.teacher.id === draft.teacher && (
                          <option value={row.teacher.id}>{row.teacher.full_name}</option>
                        )}
                        {teachers.map((teacher) => (
                          <option key={teacher.id} value={teacher.id}>
                            {teacher.status === "on_leave"
                              ? `${teacher.full_name} · on leave`
                              : `${teacher.full_name} · ${teacher.load} periods`}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                    <td className={`${td} text-right`}>
                      <label htmlFor={`periods-${row.id}`} className="sr-only">
                        {`Periods a week of ${row.subject.name}`}
                      </label>
                      <Input
                        id={`periods-${row.id}`}
                        inputMode="numeric"
                        className="ms-auto w-20 text-right"
                        disabled={!canEdit}
                        value={draft.periods}
                        aria-invalid={periodsProblem(draft.periods) ? true : undefined}
                        onChange={(event) => set(row.id, { periods: event.target.value })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {save.isError && (
        <Alert tone="danger" role="alert">
          {save.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      {badPeriods && (
        <p role="alert" className="font-sans text-caption font-semibold text-danger">
          Periods per week go from 0 to 20.
        </p>
      )}
      {canEdit && rows.length > 0 && (
        <Button
          variant="brand"
          className="self-start"
          disabled={changes.length === 0 || badPeriods}
          loading={save.isPending}
          loadingText="Saving…"
          onClick={() =>
            save.mutate(changes, {
              onSuccess: (result) =>
                onSaved(
                  result.saved === 1
                    ? "1 assignment saved."
                    : `${count(result.saved)} assignments saved.`,
                ),
            })
          }
        >
          <Check aria-hidden="true" /> Save assignments
        </Button>
      )}
    </div>
  );
}

function AssignmentCard({ onSaved }: { onSaved: (message: string) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const classes = useClasses({});
  const list = classes.data?.results ?? [];
  const wanted = params.get("class") ?? "";
  const chosen = list.find((item) => item.id === wanted) ?? list[0];
  const assignments = useAssignments(chosen?.id ?? "");
  const teachers = useTeacherOptions();

  return (
    <section aria-labelledby="assign-heading" className={cn(card, "flex flex-col gap-5")}>
      <div>
        <h2 id="assign-heading" className="font-display text-title text-ink">
          Class–subject–teacher
        </h2>
        {chosen && <p className="mt-1 font-sans text-body-sm text-muted">{chosen.name}</p>}
      </div>
      {list.length > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-field bg-surface-raised ps-3 sm:self-start">
          <label htmlFor="assign-class" className="font-sans text-body-sm text-muted">
            Class
          </label>
          <NativeSelect
            id="assign-class"
            className="min-h-11 w-auto border-0 bg-transparent font-bold shadow-none"
            value={chosen?.id ?? ""}
            onChange={(event) =>
              router.replace(`${pathname}?class=${event.target.value}`, { scroll: false })
            }
          >
            {list.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      {classes.isPending || (chosen && (assignments.isPending || teachers.isPending)) ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : classes.isError || assignments.isError || teachers.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the assignments">
          {classes.error?.message ?? assignments.error?.message ?? teachers.error?.message}
        </Alert>
      ) : !chosen ? (
        <p className="font-sans text-body-sm text-muted">No classes yet. Add them under Classes.</p>
      ) : assignments.data && teachers.data ? (
        <AssignmentTable
          key={`${chosen.id}:${assignments.dataUpdatedAt}`}
          data={assignments.data}
          teachers={teachers.data}
          onSaved={onSaved}
        />
      ) : null}
    </section>
  );
}

function Subjects() {
  const { can } = useSession();
  const subjects = useSubjects();
  const levels = useLevels(can("classes"));
  const departments = useDepartments(can("academic_setup"));
  const [editing, setEditing] = useState<{ subject: Subject | null } | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const list = subjects.data?.results ?? [];
  const levelList = levels.data?.levels ?? [];
  const levelOrder = [...levelList]
    .sort((a, b) => a.position - b.position)
    .map((level) => level.id);
  const open = (setter: () => void) => {
    setMessage(null);
    setter();
  };

  return (
    <>
      <PageHeader
        eyebrow="Academics / Subjects"
        title="Subjects & assignments"
        description={
          subjects.data
            ? `${count(list.length)} ${list.length === 1 ? "subject" : "subjects"} · assign a teacher to every subject in every class`
            : undefined
        }
        actions={
          can("subjects", "create") ? (
            <>
              {(subjects.data?.templates.length ?? 0) > 0 && (
                <Button variant="outline" onClick={() => open(() => setImporting(true))}>
                  <Upload aria-hidden="true" /> Import template
                </Button>
              )}
              <Button onClick={() => open(() => setEditing({ subject: null }))}>
                <Plus aria-hidden="true" /> Add subject
              </Button>
            </>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-6">
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>
        {subjects.isPending ? (
          <Skeleton className="h-80 rounded-2xl" />
        ) : subjects.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the subjects">
            {subjects.error.message}
          </Alert>
        ) : (
          <Catalogue
            subjects={list}
            levelOrder={levelOrder}
            onEdit={(subject) => open(() => setEditing({ subject }))}
            onDelete={(subject) => open(() => setDeleting(subject))}
          />
        )}
        {can("classes") && <AssignmentCard onSaved={setMessage} />}
      </div>
      <SubjectDialog
        target={editing}
        subjects={list}
        levels={levelList}
        departments={departments.data?.results ?? null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditing(null);
        }}
        onDone={setMessage}
      />
      <DeleteSubjectDialog
        subject={deleting}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleting(null);
        }}
        onDone={setMessage}
      />
      <TemplateDialog
        open={importing}
        templates={subjects.data?.templates ?? []}
        onOpenChange={setImporting}
        onDone={setMessage}
      />
    </>
  );
}

/** Subjects & teacher assignment (06/03). */
export function SubjectsPage() {
  return (
    <RequiresAccess module="subjects">
      <Subjects />
    </RequiresAccess>
  );
}
