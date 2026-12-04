"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Plus, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useCatalogue,
  useCreateRole,
  useDeleteRole,
  useRoles,
  useSaveRole,
  type Catalogue,
  type Role,
} from "./api";
import {
  ADMIN_MODULES,
  matrixRows,
  permissionSummary,
  samePermissions,
  toggle,
  type Permissions,
} from "./roles";
import { SettingsFrame, TabError, TabLoading } from "./settings-shell";

const MODULE_BADGE: Record<string, string> = {
  fees: "Fees",
  library: "Library",
  health: "Health",
  transport: "Transport",
  hostel: "Hostel",
  inventory: "Inventory",
  discipline: "Discipline",
  documents: "Documents",
  messaging: "Messaging",
};

// --- new role ---------------------------------------------------------------------------------

function NewRoleForm({ roles, onCreated }: { roles: Role[]; onCreated: (role: Role) => void }) {
  const create = useCreateRole();
  const [name, setName] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [error, setError] = useState<string | undefined>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = name.trim().replace(/\s+/g, " ");
    if (clean.length < 2) {
      setError("Give the role a name, like Head of Department.");
      return;
    }
    setError(undefined);
    create.mutate(
      { name: clean, ...(copyFrom ? { copy_from: copyFrom } : {}) },
      {
        onSuccess: onCreated,
        onError: (failure) => {
          if (failure instanceof ApiError) {
            setError(failure.fieldErrors.name?.[0] ?? failure.message);
          }
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {create.isError && !(create.error instanceof ApiError) && (
          <Alert tone="danger" role="alert">
            {FALLBACK_ERROR}
          </Alert>
        )}
        <Field label="Role name" required error={error}>
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        <Field label="Start from" hint="Copies its permissions and data scope; change them after.">
          {(control) => (
            <NativeSelect
              {...control}
              value={copyFrom}
              onChange={(event) => setCopyFrom(event.target.value)}
            >
              <option value="">No permissions (start empty)</option>
              {roles
                .filter((role) => !role.is_system)
                .map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.name}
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
        <Button type="submit" loading={create.isPending} loadingText="Creating…">
          Create role
        </Button>
      </DialogFooter>
    </form>
  );
}

// --- the list on the left ------------------------------------------------------------------------

function RoleList({
  roles,
  current,
  onPick,
}: {
  roles: Role[];
  current: string;
  onPick: (key: string) => void;
}) {
  return (
    <nav
      aria-labelledby="roles-heading"
      className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <h2 id="roles-heading" className="mb-3 text-display-md text-ink">
        Roles
      </h2>
      <ul className="flex flex-col gap-1">
        {roles.map((role) => {
          const badge = role.is_system ? "System" : MODULE_BADGE[role.module];
          return (
            <li key={role.key}>
              <button
                type="button"
                aria-current={role.key === current ? "true" : undefined}
                onClick={() => onPick(role.key)}
                className={cn(
                  "hover-tint flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-left font-sans focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-success",
                  role.key === current && "bg-accent-soft",
                )}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="text-body-sm font-bold text-ink">{role.name}</span>
                  <span className="text-caption text-muted">
                    {role.users === 1 ? "1 user" : `${role.users} users`}
                  </span>
                </span>
                {badge && (
                  <Badge
                    tone={role.is_system ? "neutral" : role.module_enabled ? "accent" : "neutral"}
                  >
                    {role.module_enabled || role.is_system ? badge : `${badge} · off`}
                  </Badge>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// --- the editor on the right ---------------------------------------------------------------------

function DeleteRole({ role, onDeleted }: { role: Role; onDeleted: () => void }) {
  const remove = useDeleteRole();
  const [open, setOpen] = useState(false);
  if (role.is_system || role.is_protected) return null;
  return (
    <>
      <Button variant="ghost" className="text-danger sm:mr-auto" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden="true" /> Delete role
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          size="sm"
          title={`Delete ${role.name}?`}
          description={
            role.users > 0
              ? `${role.users === 1 ? "1 person has" : `${role.users} people have`} this role. Give them another role first.`
              : "Nobody has this role. Deleting it can’t be undone."
          }
        >
          {remove.isError && (
            <DialogBody>
              <Alert tone="danger" role="alert">
                {remove.error.message || FALLBACK_ERROR}
              </Alert>
            </DialogBody>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Keep it</Button>
            </DialogClose>
            <Button
              variant="danger"
              disabled={role.users > 0}
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() =>
                remove.mutate(role.key, {
                  onSuccess: () => {
                    setOpen(false);
                    onDeleted();
                  },
                })
              }
            >
              Delete role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RoleEditor({
  role,
  catalogue,
  onDeleted,
}: {
  role: Role;
  catalogue: Catalogue;
  onDeleted: () => void;
}) {
  const { can } = useSession();
  const save = useSaveRole();
  const locked = role.is_system;
  const editable = can("roles", "edit") && !locked;

  const [base, setBase] = useState(role);
  const [name, setName] = useState(role.name);
  const [scope, setScope] = useState(role.data_scope);
  const [twoStep, setTwoStep] = useState(role.requires_two_step);
  const [permissions, setPermissions] = useState<Permissions>(role.permissions);
  const [nameError, setNameError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);

  const dirty =
    name.trim() !== base.name ||
    scope !== base.data_scope ||
    twoStep !== base.requires_two_step ||
    !samePermissions(permissions, base.permissions);

  // Saved (here or elsewhere) while nothing is being edited: show what's saved.
  if (role !== base && !dirty) {
    setBase(role);
    setName(role.name);
    setScope(role.data_scope);
    setTwoStep(role.requires_two_step);
    setPermissions(role.permissions);
  }

  const { on, off } = matrixRows(catalogue);
  const actions = catalogue.actions;

  function tick(module: string, action: string, checked: boolean) {
    setSaved(false);
    setPermissions((current) => toggle(current, module, action, checked));
  }

  function discard() {
    setName(base.name);
    setScope(base.data_scope);
    setTwoStep(base.requires_two_step);
    setPermissions(base.permissions);
    setNameError(undefined);
  }

  function submit() {
    const clean = name.trim().replace(/\s+/g, " ");
    if (clean.length < 2) {
      setNameError("Give the role a name.");
      return;
    }
    setNameError(undefined);
    save.mutate(
      {
        key: role.key,
        ...(clean !== base.name ? { name: clean } : {}),
        ...(scope !== base.data_scope ? { data_scope: scope } : {}),
        ...(twoStep !== base.requires_two_step ? { requires_two_step: twoStep } : {}),
        ...(!samePermissions(permissions, base.permissions) ? { permissions } : {}),
      },
      {
        onSuccess: (next) => {
          setBase(next);
          setName(next.name);
          setScope(next.data_scope);
          setTwoStep(next.requires_two_step);
          setPermissions(next.permissions);
          setSaved(true);
        },
        onError: (failure) => {
          if (failure instanceof ApiError && failure.fieldErrors.name?.[0]) {
            setNameError(failure.fieldErrors.name[0]);
          }
        },
      },
    );
  }

  return (
    <section
      aria-labelledby="role-editor-heading"
      className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-7"
    >
      <div className="flex flex-col gap-1">
        <h2 id="role-editor-heading" className="text-display-md text-ink">
          {`${base.name} · permissions`}
        </h2>
        <p className="font-sans text-body-sm text-muted">
          {`${permissionSummary(permissions)}${role.description ? ` · ${role.description}` : ""}`}
        </p>
      </div>

      {locked && (
        <Alert tone="info">
          The Super Admin can do everything, always. This role can’t be changed or deleted.
        </Alert>
      )}
      {!locked && role.is_protected && (
        <Alert tone="info">
          School Admins always keep Users, Roles & permissions, Settings and the Audit log, so
          nobody can be locked out of the school’s settings.
        </Alert>
      )}
      {!role.module_enabled && (
        <Alert tone="warning">
          This role belongs to a module that’s turned off. Its people keep their accounts, but the
          module’s pages are hidden until it’s on again.
        </Alert>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Role name" error={nameError}>
          {(control) => (
            <Input
              {...control}
              disabled={!editable}
              maxLength={60}
              value={name}
              onChange={(event) => {
                setSaved(false);
                setName(event.target.value);
              }}
            />
          )}
        </Field>
        <Field label="Data scope" hint="Which records people with this role see">
          {(control) => (
            <NativeSelect
              {...control}
              disabled={!editable}
              value={scope}
              onChange={(event) => {
                setSaved(false);
                setScope(event.target.value);
              }}
            >
              {catalogue.data_scopes.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>

      {role.kind === "staff" && (
        <Checkbox
          checked={locked || role.two_step_forced || twoStep}
          disabled={!editable || role.two_step_forced}
          onChange={(event) => {
            setSaved(false);
            setTwoStep(event.target.checked);
          }}
          label="Require two-step verification"
          description={
            role.two_step_forced
              ? `KenteEdu requires it for ${base.name}s at every school.`
              : "Everyone with this role signs in with a code by SMS or an authenticator app as well as their password. Those without it are asked to turn it on."
          }
        />
      )}

      <div className="relative -mx-2 overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse font-sans">
          <caption className="sr-only">{`What ${base.name} can do in each module`}</caption>
          <thead>
            <tr className="border-b border-line text-micro tracking-[0.08em] text-ink-soft uppercase">
              <th scope="col" className="px-2 py-3 text-left font-bold">
                Module
              </th>
              {actions.map((action) => (
                <th key={action.key} scope="col" className="px-2 py-3 text-center font-bold">
                  {action.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {on.map((module) => {
              const granted = new Set(locked ? module.actions : (permissions[module.key] ?? []));
              const kept = role.is_protected && ADMIN_MODULES.has(module.key);
              return (
                <tr key={module.key} className="border-b border-line">
                  <th
                    scope="row"
                    className="px-2 py-3.5 text-left text-body-sm font-semibold text-ink"
                  >
                    {module.label}
                  </th>
                  {actions.map((action) => (
                    <td key={action.key} className="px-2 py-2 text-center">
                      {module.actions.includes(action.key) ? (
                        <input
                          type="checkbox"
                          aria-label={`${action.label} ${module.label}`}
                          checked={kept || granted.has(action.key)}
                          disabled={!editable || kept}
                          onChange={(event) => tick(module.key, action.key, event.target.checked)}
                          className="size-5 cursor-pointer accent-success disabled:cursor-not-allowed"
                        />
                      ) : (
                        <span aria-hidden="true" className="text-muted">
                          —
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
            {off.map((module) => (
              <tr key={module.key} className="border-b border-line">
                <th
                  scope="row"
                  className="px-2 py-3.5 text-left text-body-sm font-normal text-muted"
                >
                  {module.label}
                </th>
                <td colSpan={actions.length} className="px-2 py-3 text-body-sm text-muted">
                  Module off
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="font-sans text-body-sm text-ink-soft">
        Permissions for a module that’s off are kept and come back when it’s turned on. People with
        this role get the change at their next page.
      </p>

      {save.isError && !nameError && (
        <Alert tone="danger" role="alert">
          {save.error.message || FALLBACK_ERROR}
        </Alert>
      )}

      {editable && (
        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-end">
          {can("roles", "delete") && <DeleteRole role={base} onDeleted={onDeleted} />}
          <p role="status" className="font-sans text-body-sm text-muted">
            {saved && !dirty ? "Role saved." : dirty ? "You have unsaved changes." : ""}
          </p>
          <Button variant="ghost" className="text-success" disabled={!dirty} onClick={discard}>
            Cancel
          </Button>
          <Button loading={save.isPending} loadingText="Saving…" disabled={!dirty} onClick={submit}>
            <Check aria-hidden="true" /> Save role
          </Button>
        </div>
      )}
    </section>
  );
}

function RolesBody() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const roles = useRoles();
  const catalogue = useCatalogue();
  const [creating, setCreating] = useState(false);

  const pick = (key: string | null) =>
    router.replace(key ? `${pathname}?role=${encodeURIComponent(key)}` : pathname, {
      scroll: false,
    });

  const list = roles.data ?? [];
  const wanted = params.get("role");
  const current =
    list.find((role) => role.key === wanted) ?? list.find((role) => !role.is_system) ?? list[0];

  return (
    <SettingsFrame
      tab="roles"
      actions={
        can("roles", "create") && (
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" /> New role
          </Button>
        )
      }
    >
      {roles.isPending || catalogue.isPending ? (
        <TabLoading />
      ) : roles.isError ? (
        <TabError message={roles.error.message} onRetry={() => void roles.refetch()} />
      ) : catalogue.isError ? (
        <TabError message={catalogue.error.message} onRetry={() => void catalogue.refetch()} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <RoleList roles={list} current={current?.key ?? ""} onPick={pick} />
          {current ? (
            <RoleEditor
              key={current.key}
              role={current}
              catalogue={catalogue.data}
              onDeleted={() => pick(null)}
            />
          ) : (
            <Skeleton className="h-96 rounded-2xl" />
          )}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent
          size="sm"
          title="New role"
          description="Name it, then tick what it can do. Give it to people from the Users tab."
        >
          {creating && (
            <NewRoleForm
              roles={list}
              onCreated={(role) => {
                setCreating(false);
                pick(role.key);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </SettingsFrame>
  );
}

/** Settings → Roles & permissions (09/04): the roles and their module × action matrix. */
export function RolesPage() {
  const { can } = useSession();
  if (!can("roles")) {
    return (
      <SettingsFrame tab="roles">
        <span />
      </SettingsFrame>
    );
  }
  return <RolesBody />;
}
