"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import {
  Ellipsis,
  KeyRound,
  Mail,
  Plus,
  RotateCcw,
  Search,
  ShieldOff,
  UserCog,
  UserRoundX,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import {
  useRoles,
  useUsers,
  useUserStats,
  type BulkAction,
  type Role,
  type SchoolUser,
  type UserAction,
} from "./api";
import { InviteDialog } from "./invite-dialog";
import { SettingsFrame, TabError } from "./settings-shell";
import { BULK_COPY, BulkActionDialog, ChangeRoleDialog, UserActionDialog } from "./user-dialogs";
import {
  assignableRoles,
  isAdminRole,
  lastActive,
  rowActions,
  STATUSES,
  TWO_STEP,
  userFiltersFrom,
  userQuery,
  userSearch,
  type RowAction,
  type UserFilters,
} from "./users";

const MENU: Record<RowAction, { label: string; icon: ReactNode; danger?: boolean }> = {
  "change-role": { label: "Change role", icon: <UserCog aria-hidden="true" /> },
  "resend-invitation": { label: "Resend invitation", icon: <Mail aria-hidden="true" /> },
  "reset-password": { label: "Send password reset", icon: <KeyRound aria-hidden="true" /> },
  "reset-two-step": { label: "Reset two-step", icon: <ShieldOff aria-hidden="true" /> },
  reactivate: { label: "Reactivate", icon: <RotateCcw aria-hidden="true" /> },
  suspend: { label: "Suspend", icon: <UserRoundX aria-hidden="true" />, danger: true },
};

const STATUS_TONE = { active: "success", invited: "info", suspended: "danger" } as const;

function Stats() {
  const stats = useUserStats();
  if (stats.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (stats.isError) return null;
  const figures = stats.data;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Users"
        value={count(figures.users)}
        detail="Staff, parents & students"
        bar="green"
      />
      <StatCard label="Active this week" value={count(figures.active_this_week)} bar="gold" />
      <StatCard
        label="Pending invites"
        value={count(figures.pending_invites)}
        detail="Not accepted yet"
        bar="ink"
      />
      <StatCard
        label="2-step verification"
        value={`${figures.two_step_percent}%`}
        detail="Of staff accounts"
        bar="red"
      />
    </div>
  );
}

function RowMenu({
  user,
  actions,
  onChoose,
}: {
  user: SchoolUser;
  actions: RowAction[];
  onChoose: (action: RowAction) => void;
}) {
  if (actions.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">{`Actions for ${user.full_name}`}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {actions.map((action) => {
          const { label, icon, danger } = MENU[action];
          return (
            <Fragment key={action}>
              {danger && <DropdownMenuSeparator />}
              <DropdownMenuItem
                tone={danger ? "danger" : "default"}
                onSelect={() => onChoose(action)}
              >
                {icon} {label}
              </DropdownMenuItem>
            </Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FilterBar({
  filters,
  roles,
  onChange,
}: {
  filters: UserFilters;
  roles: Role[];
  onChange: (next: Partial<UserFilters>) => void;
}) {
  const apply = useCallback((q: string) => onChange({ q }), [onChange]);
  const [q, setQ] = useSearchBox(filters.q, apply);
  const select = "w-auto min-w-36";
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="relative min-w-60 flex-1">
        <label htmlFor="users-search" className="sr-only">
          Search name, email or phone
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
        />
        <Input
          id="users-search"
          type="search"
          className="ps-11"
          placeholder="Search name, email or phone"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="users-role" className="font-sans text-label text-muted">
          Role
        </label>
        <NativeSelect
          id="users-role"
          className={select}
          value={filters.role}
          onChange={(event) => onChange({ role: event.target.value })}
        >
          <option value="">All</option>
          {roles.map((role) => (
            <option key={role.key} value={role.key}>
              {role.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="users-status" className="font-sans text-label text-muted">
          Status
        </label>
        <NativeSelect
          id="users-status"
          className={select}
          value={filters.status}
          onChange={(event) => onChange({ status: event.target.value as UserFilters["status"] })}
        >
          <option value="">All</option>
          {STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="users-two-step" className="font-sans text-label text-muted">
          2-step
        </label>
        <NativeSelect
          id="users-two-step"
          className={select}
          value={filters.two_step}
          onChange={(event) =>
            onChange({ two_step: event.target.value as UserFilters["two_step"] })
          }
        >
          <option value="">All</option>
          {TWO_STEP.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle text-body-sm text-ink";

/** The bulk actions that make sense for what's ticked. */
function bulkChoices(users: SchoolUser[]): BulkAction[] {
  const choices: BulkAction[] = [];
  if (users.some((user) => user.status === "active")) choices.push("reset_password");
  if (users.some((user) => user.status === "invited")) choices.push("resend_invitation");
  if (users.some((user) => user.status === "suspended")) choices.push("reactivate");
  if (users.some((user) => user.status !== "suspended")) choices.push("suspend");
  return choices;
}

function UsersList() {
  const { account, can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = userFiltersFrom(params);
  const search = userSearch(filters);
  const users = useUsers(userQuery(filters));
  // The role names come from Roles & permissions; without it, the menus can't offer roles.
  const roles = useRoles(can("roles"));
  const [now] = useState(() => new Date());

  const [selected, setSelected] = useState<ReadonlyMap<string, SchoolUser>>(new Map());
  const [selectedFor, setSelectedFor] = useState(search);
  // A new search or page starts a new selection.
  if (selectedFor !== search) {
    setSelectedFor(search);
    setSelected(new Map());
  }

  const [inviting, setInviting] = useState(false);
  const [changing, setChanging] = useState<SchoolUser | null>(null);
  const [acting, setActing] = useState<{ user: SchoolUser; action: UserAction } | null>(null);
  const [bulk, setBulk] = useState<{ action: BulkAction; users: SchoolUser[] } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canEdit = can("users", "edit");
  const canCreate = can("users", "create");
  const me = { id: account.id, role: account.role.key };
  const roleList = roles.data ?? [];
  const giveable = assignableRoles(roleList, account.role.key);

  const change = useCallback(
    (next: Partial<UserFilters>) => {
      const merged = { ...userFiltersFrom(params), ...next };
      if (!("page" in next)) merged.page = 1;
      router.replace(`${pathname}${userSearch(merged)}`, { scroll: false });
    },
    [params, pathname, router],
  );

  function choose(user: SchoolUser, action: RowAction) {
    setMessage(null);
    if (action === "change-role") setChanging(user);
    else setActing({ user, action });
  }

  function tick(user: SchoolUser, on: boolean) {
    setSelected((current) => {
      const next = new Map(current);
      if (on) next.set(user.id, user);
      else next.delete(user.id);
      return next;
    });
  }

  const rows = users.data?.results ?? [];
  const pickable = rows.filter(
    (user) => rowActions(user, me, { edit: canEdit, create: canCreate }).length > 0,
  );
  const allTicked = pickable.length > 0 && pickable.every((user) => selected.has(user.id));
  const chosen = [...selected.values()];
  const bulkActions = canEdit ? bulkChoices(chosen) : [];
  const selecting = canEdit && pickable.length > 0;

  return (
    <SettingsFrame
      tab="users"
      actions={
        canCreate && (
          <Button
            onClick={() => {
              setMessage(null);
              setInviting(true);
            }}
          >
            <Plus aria-hidden="true" /> Invite user
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-6">
        <Stats />
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>

        <section
          aria-label="Users"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <FilterBar filters={filters} roles={roleList} onChange={change} />

          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-subtle px-4 py-3 font-sans text-body-sm">
              <span className="mr-auto font-bold text-ink">
                {chosen.length === 1 ? "1 selected" : `${chosen.length} selected`}
              </span>
              {bulkActions.map((action) => (
                <Button
                  key={action}
                  size="sm"
                  variant="outline"
                  className={BULK_COPY[action].danger ? "text-danger" : undefined}
                  onClick={() => setBulk({ action, users: chosen })}
                >
                  {BULK_COPY[action].label}
                </Button>
              ))}
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Map())}>
                Clear
              </Button>
            </div>
          )}

          {users.isPending ? (
            <div role="status" aria-label="Loading users" className="flex flex-col gap-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : users.isError ? (
            <TabError
              message={users.error.message || FALLBACK_ERROR}
              onRetry={() => void users.refetch()}
            />
          ) : rows.length === 0 ? (
            <p className="py-10 text-center font-sans text-body-sm text-muted">
              {search ? "Nobody matches these filters." : "No users yet. Invite your team."}
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
                <caption className="sr-only">School users</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {selecting && (
                      <th scope="col" className={`${th} w-12`}>
                        <input
                          type="checkbox"
                          aria-label="Select everyone on this page"
                          checked={allTicked}
                          onChange={(event) =>
                            pickable.forEach((user) => tick(user, event.target.checked))
                          }
                          className="size-5 cursor-pointer accent-success"
                        />
                      </th>
                    )}
                    <th scope="col" className={th}>
                      User
                    </th>
                    <th scope="col" className={th}>
                      Role
                    </th>
                    <th scope="col" className={th}>
                      Last active
                    </th>
                    <th scope="col" className={th}>
                      2-step
                    </th>
                    <th scope="col" className={th}>
                      Status
                    </th>
                    <th scope="col" className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((user) => {
                    const actions = rowActions(user, me, { edit: canEdit, create: canCreate });
                    return (
                      <tr key={user.id} className="border-b border-line last:border-0">
                        {selecting && (
                          <td className={td}>
                            {actions.length > 0 && (
                              <input
                                type="checkbox"
                                aria-label={`Select ${user.full_name}`}
                                checked={selected.has(user.id)}
                                onChange={(event) => tick(user, event.target.checked)}
                                className="size-5 cursor-pointer accent-success"
                              />
                            )}
                          </td>
                        )}
                        <td className={td}>
                          <div className="flex items-center gap-3">
                            <Avatar name={user.full_name} colorKey={user.id} />
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-2 font-semibold">
                                {user.full_name}
                                {user.id === account.id && <Badge tone="info">You</Badge>}
                              </p>
                              <p className="truncate text-caption text-muted">{user.contact}</p>
                            </div>
                          </div>
                        </td>
                        <td className={td}>
                          <Badge tone={isAdminRole(user.role.key) ? "brand" : "neutral"}>
                            {user.role.name}
                          </Badge>
                        </td>
                        <td className={`${td} whitespace-nowrap text-ink-soft`}>
                          {user.last_active_at ? (
                            <time dateTime={user.last_active_at}>
                              {lastActive(user.last_active_at, now)}
                            </time>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={td}>
                          <Badge tone={user.two_step ? "success" : "neutral"}>
                            {user.two_step ? "On" : "Off"}
                          </Badge>
                        </td>
                        <td className={td}>
                          <Badge tone={STATUS_TONE[user.status]}>
                            {user.status_label || user.status}
                          </Badge>
                        </td>
                        <td className={`${td} text-right`}>
                          <RowMenu
                            user={user}
                            actions={actions}
                            onChoose={(action) => choose(user, action)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {users.data && users.data.count > 0 && (
            <Pagination
              page={users.data.page}
              pageSize={users.data.page_size}
              count={users.data.count}
              totalPages={users.data.total_pages}
              noun="users"
              onPageChange={(page) => change({ page })}
            />
          )}
        </section>
      </div>

      <InviteDialog
        open={inviting}
        roles={giveable}
        onOpenChange={setInviting}
        onDone={setMessage}
      />
      <ChangeRoleDialog
        user={changing}
        roles={giveable}
        onOpenChange={(open) => {
          if (!open) setChanging(null);
        }}
      />
      <UserActionDialog
        target={acting}
        onOpenChange={(open) => {
          if (!open) setActing(null);
        }}
        onDone={setMessage}
      />
      <BulkActionDialog
        target={bulk}
        onOpenChange={(open) => {
          if (!open) setBulk(null);
        }}
        onFinished={() => setSelected(new Map())}
      />
    </SettingsFrame>
  );
}

/** Settings → Users (09/03): everyone with an account, their roles and access. */
export function UsersPage() {
  const { can } = useSession();
  if (!can("users")) {
    return (
      <SettingsFrame tab="users">
        <span />
      </SettingsFrame>
    );
  }
  return <UsersList />;
}
