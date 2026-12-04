"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Ellipsis, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";

import { AcademicFrame } from "./academic-frame";
import {
  useDeleteDepartment,
  useDepartments,
  useSaveDepartment,
  useStaffOptions,
  type Department,
} from "./api";

type Editing = { department: Department | null } | null;

function DepartmentForm({
  department,
  suggestions,
  taken,
  onDone,
}: {
  department: Department | null;
  suggestions: string[];
  taken: string[];
  onDone: (message: string) => void;
}) {
  const { can } = useSession();
  const save = useSaveDepartment();
  const staff = useStaffOptions(can("classes"));
  const staffList = staff.data;
  const [name, setName] = useState(department?.name ?? "");
  const [head, setHead] = useState(department?.head?.id ?? "");
  const [error, setError] = useState<string | undefined>();
  const unused = suggestions.filter(
    (item) => !taken.some((other) => other.toLowerCase() === item.toLowerCase()),
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) {
      setError("Give the department a name.");
      return;
    }
    setError(undefined);
    save.mutate(
      { id: department?.id, name: clean, head: head || null },
      {
        onSuccess: (saved) =>
          onDone(department ? `${saved.name} is saved.` : `${saved.name} is added.`),
        onError: (failure) => {
          if (failure instanceof ApiError) setError(failure.fieldErrors.name?.[0]);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {save.isError && !error && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Field id="department-name" label="Name" required error={error}>
          {(control) => (
            <Input
              {...control}
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        {!department && unused.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {unused.map((item) => (
              <button
                key={item}
                type="button"
                className="hover-tint min-h-9 rounded-full border border-line bg-surface px-3 font-sans text-caption text-ink"
                onClick={() => setName(item)}
              >
                {item}
              </button>
            ))}
          </div>
        )}
        {staffList && (
          <Field id="department-head" label="Head of department" optional>
            {(control) => (
              <NativeSelect
                {...control}
                value={head}
                onChange={(event) => setHead(event.target.value)}
              >
                <option value="">Nobody yet</option>
                {staffList.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.role ? `${person.full_name} · ${person.role}` : person.full_name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          {department ? "Save department" : "Add department"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeleteDialog({
  department,
  onOpenChange,
  onDone,
}: {
  department: Department | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const remove = useDeleteDepartment();
  return (
    <Dialog open={department !== null} onOpenChange={onOpenChange}>
      <DialogContent
        title={department ? `Delete ${department.name}?` : "Delete department"}
        description="Its staff and subjects stay; they’re just no longer in a department."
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
            onClick={() => {
              if (!department) return;
              remove.mutate(department.id, {
                onSuccess: () => {
                  onDone(`${department.name} is deleted.`);
                  onOpenChange(false);
                },
              });
            }}
          >
            Delete department
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Departments() {
  const { can } = useSession();
  const departments = useDepartments();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Department | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const canEdit = can("academic_setup", "edit");

  if (departments.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (departments.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the departments">
        {departments.error.message}
      </Alert>
    );
  }
  const list = departments.data.results;

  return (
    <section
      aria-labelledby="departments-heading"
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="departments-heading" className="font-display text-title text-ink sm:me-auto">
          Departments
        </h2>
        {canEdit && (
          <Button
            variant="outline"
            onClick={() => {
              setMessage(null);
              setEditing({ department: null });
            }}
          >
            <Plus aria-hidden="true" /> Add department
          </Button>
        )}
      </div>
      <div role="status" className={message ? "" : "sr-only"}>
        {message && <Alert tone="success">{message}</Alert>}
      </div>
      {list.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">
          No departments yet. Staff and subjects can be grouped under them.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {list.map((department) => (
            <li
              key={department.id}
              className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5"
            >
              <div className="flex items-start gap-2">
                <h3 className="min-w-0 flex-1 font-display text-title text-ink">
                  {department.name}
                </h3>
                {canEdit && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
                      <Ellipsis aria-hidden="true" className="size-5" />
                      <span className="sr-only">{`Actions for ${department.name}`}</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem
                        onSelect={() => {
                          setMessage(null);
                          setEditing({ department });
                        }}
                      >
                        <Pencil aria-hidden="true" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem tone="danger" onSelect={() => setDeleting(department)}>
                        <Trash2 aria-hidden="true" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              {department.head ? (
                <div className="flex items-center gap-3">
                  <Avatar name={department.head.full_name} colorKey={department.head.id} />
                  <div className="min-w-0">
                    <p className="truncate font-sans text-body-sm font-bold text-ink">
                      {department.head.full_name}
                    </p>
                    <p className="font-sans text-caption text-muted">Head of department</p>
                  </div>
                </div>
              ) : (
                <p className="font-sans text-body-sm text-muted">No head of department yet</p>
              )}
              <p className="mt-auto font-sans text-caption text-ink-soft">
                {`${department.teachers} ${department.teachers === 1 ? "teacher" : "teachers"} · ${department.subjects} ${
                  department.subjects === 1 ? "subject" : "subjects"
                }`}
              </p>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent
          title={editing?.department ? `Edit ${editing.department.name}` : "Add department"}
          description="Departments group staff and subjects, with a head who sees them together."
        >
          {editing && (
            <DepartmentForm
              key={editing.department?.id ?? "new"}
              department={editing.department}
              suggestions={departments.data.suggestions}
              taken={list.map((item) => item.name)}
              onDone={(text) => {
                setMessage(text);
                setEditing(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <DeleteDialog
        department={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onDone={setMessage}
      />
    </section>
  );
}

/** Academic setup → Departments (06/01). */
export function DepartmentsPage() {
  return (
    <AcademicFrame tab="departments">
      <Departments />
    </AcademicFrame>
  );
}
