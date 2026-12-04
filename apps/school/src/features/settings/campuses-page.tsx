"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Switch } from "@repo/ui/switch";
import { useConfirm } from "@repo/ui/confirm";
import { MapPin, Plus } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useClasses } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useCampusAccess,
  useCampuses,
  useDeleteCampus,
  useMoveClasses,
  useSaveCampus,
  useSetCampusAccess,
  type Campus,
  type CampusPerson,
} from "./campuses-api";
import { SettingsFrame, TabError, TabLoading } from "./settings-shell";

const card = "rounded-2xl border border-line bg-surface-raised p-5";
const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";

function CampusDialog({ campus, onClose }: { campus?: Campus; onClose: () => void }) {
  const save = useSaveCampus();
  const [values, setValues] = useState(() => ({
    name: campus?.name ?? "",
    code: campus?.code ?? "",
    head: campus?.head ?? "",
    phone: campus?.phone ?? "",
    address: campus?.address ?? "",
    active: campus?.active ?? true,
  }));
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const text = (
    key: "name" | "code" | "head" | "phone" | "address",
    label: string,
    max: number,
  ) => (
    <Field id={`campus-${key}`} label={label} required={key === "name"} optional={key !== "name"}>
      {(control) => (
        <Input
          {...control}
          required={key === "name"}
          maxLength={max}
          value={values[key]}
          onChange={(event) => set({ [key]: event.target.value })}
        />
      )}
    </Field>
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={campus ? `Change ${campus.name}` : "Add a campus"}>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(
              {
                id: campus?.id,
                body: {
                  name: values.name.trim(),
                  code: values.code.trim(),
                  head: values.head.trim(),
                  phone: values.phone.trim(),
                  address: values.address.trim(),
                  ...(campus ? { active: values.active } : {}),
                },
              },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {save.error.message || FALLBACK_ERROR}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
              {text("name", "Name", 80)}
              {text("code", "Short code", 10)}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {text("head", "Campus head", 100)}
              {text("phone", "Phone", 20)}
            </div>
            {text("address", "Address", 200)}
            {campus && (
              <Switch
                label="In use"
                checked={values.active}
                onCheckedChange={(checked) => set({ active: checked })}
              />
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              {campus ? "Save campus" : "Add campus"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AccessDialog({
  person,
  campuses,
  onClose,
}: {
  person: CampusPerson;
  campuses: Campus[];
  onClose: () => void;
}) {
  const save = useSetCampusAccess();
  const [chosen, setChosen] = useState<string[]>(() => person.campuses.map((c) => c.id));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={`Campuses for ${person.full_name}`}
        description="Tick none for the whole school. With campuses ticked they see only those campuses’ students, classes, staff, fees and figures."
        size="sm"
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate({ id: person.id, campuses: chosen }, { onSuccess: onClose });
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {save.error.message || FALLBACK_ERROR}
              </Alert>
            )}
            <div className="flex flex-col gap-3">
              {campuses.map((campus) => (
                <Checkbox
                  key={campus.id}
                  label={campus.name}
                  checked={chosen.includes(campus.id)}
                  onChange={(event) =>
                    setChosen((current) =>
                      event.target.checked
                        ? [...current, campus.id]
                        : current.filter((id) => id !== campus.id),
                    )
                  }
                />
              ))}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ClassCampuses({ campuses }: { campuses: Campus[] }) {
  const { account } = useSession();
  const classes = useClasses({});
  const move = useMoveClasses();
  const narrowed = Boolean(account.campuses?.current);
  return (
    <section aria-labelledby="campus-classes" className={card}>
      <h2 id="campus-classes" className="font-sans text-title text-ink">
        Classes
      </h2>
      <p className="mt-1 font-sans text-body-sm text-ink-soft">
        Each class belongs to a campus, and its students with it. Class names must differ between
        campuses (JHS 1A at Main, JHS 1K at Kasoa).
      </p>
      {narrowed && (
        <Alert tone="info" className="mt-3">
          The campus switcher is showing one campus. Choose “All campuses” to see every class.
        </Alert>
      )}
      {move.isError && (
        <Alert tone="danger" role="alert" className="mt-3">
          {move.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <div className="mt-4">
        {classes.isPending ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : classes.isError ? (
          <Alert tone="danger" role="alert">
            {classes.error.message}
          </Alert>
        ) : (
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[28rem]">
              <caption className="sr-only">Classes and their campuses</caption>
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Class</th>
                  <th className={th}>Students</th>
                  <th className={th}>Campus</th>
                </tr>
              </thead>
              <tbody>
                {classes.data.results.map((row) => (
                  <tr key={row.id} className="border-b border-line last:border-0">
                    <td className={cn(td, "font-bold")}>{row.name}</td>
                    <td className={td}>{row.enrolled}</td>
                    <td className={td}>
                      <NativeSelect
                        aria-label={`Campus of ${row.name}`}
                        className="w-auto min-w-44"
                        value={row.campus?.id ?? ""}
                        disabled={move.isPending}
                        onChange={(event) =>
                          event.target.value &&
                          move.mutate({ campus: event.target.value, classes: [row.id] })
                        }
                      >
                        {!row.campus && <option value="">Not set</option>}
                        {campuses.map((campus) => (
                          <option key={campus.id} value={campus.id}>
                            {campus.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function People({ campuses }: { campuses: Campus[] }) {
  const { can } = useSession();
  const people = useCampusAccess(can("users"));
  const [editing, setEditing] = useState<CampusPerson | null>(null);
  if (!can("users")) return null;
  return (
    <section aria-labelledby="campus-people" className={card}>
      <h2 id="campus-people" className="font-sans text-title text-ink">
        Who sees which campus
      </h2>
      <p className="mt-1 font-sans text-body-sm text-ink-soft">
        A campus head, its teachers and office can be limited to their campus. Everyone else sees
        the whole school and picks a campus with the switcher at the top.
      </p>
      <div className="mt-4">
        {people.isPending ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : people.isError ? (
          <Alert tone="danger" role="alert">
            {people.error.message}
          </Alert>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {people.data.results.map((person) => (
              <li
                key={person.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <span className="min-w-0 font-sans">
                  <span className="block text-body font-bold text-ink">{person.full_name}</span>
                  <span className="text-body-sm text-ink-soft">{person.role}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {person.campuses.length === 0 ? (
                    <Badge>Whole school</Badge>
                  ) : (
                    person.campuses.map((campus) => (
                      <Badge key={campus.id} tone="info">
                        {campus.name}
                      </Badge>
                    ))
                  )}
                  {!person.fixed && can("users", "edit") && (
                    <Button size="sm" variant="outline" onClick={() => setEditing(person)}>
                      Change
                      <span className="sr-only">{` ${person.full_name}`}</span>
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {editing && (
        <AccessDialog person={editing} campuses={campuses} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function CampusesTab() {
  const confirm = useConfirm();
  const list = useCampuses();
  const remove = useDeleteCampus();
  const [editing, setEditing] = useState<Campus | "new" | null>(null);
  if (list.isPending) return <TabLoading />;
  if (list.isError) return <TabError message={list.error.message} onRetry={() => list.refetch()} />;
  const data = list.data;
  if (!data.manages) {
    return (
      <Alert tone="info">
        Campuses are kept by the main office: School Admins who see every campus.
      </Alert>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="campus-list" className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="campus-list" className="font-sans text-title text-ink">
            Campuses
          </h2>
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" /> Add campus
          </Button>
        </div>
        {data.results.length === 0 && (
          <p className="mt-3 font-sans text-body-sm text-ink-soft">
            Add your first campus (your main site): every class goes on it. Then add the others and
            move their classes.
          </p>
        )}
        {remove.isError && (
          <Alert tone="danger" role="alert" className="mt-3">
            {remove.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.results.map((campus) => (
            <li key={campus.id} className="flex flex-col gap-2 rounded-xl border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2 font-sans text-body font-bold text-ink">
                  <MapPin aria-hidden="true" className="size-4 text-muted" />
                  {campus.name}
                </span>
                {campus.code && <Badge>{campus.code}</Badge>}
              </div>
              <p className="font-sans text-body-sm text-ink-soft">
                {[
                  `${campus.classes} class${campus.classes === 1 ? "" : "es"}`,
                  campus.students !== null ? `${campus.students} students` : "",
                  campus.head,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {!campus.active && <Badge>Not in use</Badge>}
              <span className="mt-auto flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => setEditing(campus)}>
                  Change
                  <span className="sr-only">{` ${campus.name}`}</span>
                </Button>
                {campus.classes === 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      if (
                        await confirm({
                          title: `Delete ${campus.name}?`,
                          confirmLabel: "Delete campus",
                        })
                      )
                        remove.mutate(campus.id);
                    }}
                  >
                    Delete
                    <span className="sr-only">{` ${campus.name}`}</span>
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
      {data.results.length > 0 && <ClassCampuses campuses={data.results} />}
      {data.results.length > 1 && <People campuses={data.results} />}
      {editing && (
        <CampusDialog
          campus={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

/** Settings → Campuses (/settings/campuses): the school's sites, their classes, and who is
 * limited to which campus (Multi-Campus). */
export function CampusesPage() {
  return (
    <SettingsFrame tab="campuses">
      <CampusesTab />
    </SettingsFrame>
  );
}
