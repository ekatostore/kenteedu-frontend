"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Field } from "@repo/ui/field";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import {
  CalendarOff,
  Ellipsis,
  KeyRound,
  MessageSquare,
  Pencil,
  RotateCcw,
  Send,
  UserRoundX,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { MODULE_LABELS } from "@/features/auth/access";
import { useSession } from "@/features/auth/session";
import { ProfileDocuments } from "@/features/documents/document-list";
import { PhotoAvatar, PhotoControls } from "@/features/photos/photo";
import { useRoles, useUserAction } from "@/features/settings/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { StaffWeek } from "@/features/timetable/timetable-page";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth, stamp } from "@/lib/format";

import { StaffActivity } from "./activity";
import { useCreateAccount, useStaffMember, type StaffMember } from "./api";
import { rowStatus, CONTRACTS } from "./staff-form";
import { PermissionsButton } from "./permissions-dialog";
import { StatusDialog, type StatusChange } from "./status-dialog";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "teaching", label: "Classes & subjects" },
  { key: "access", label: "Access & role" },
  { key: "timetable", label: "Timetable" },
  { key: "documents", label: "Documents" },
  { key: "activity", label: "Activity" },
] as const;

type Tab = (typeof TABS)[number]["key"];

function monthYear(value: string | null): string {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString("en-GH", { month: "short", year: "numeric" });
}

function day(value: string | null): string {
  if (!value) return "—";
  return `${dayMonth(value)} ${value.slice(0, 4)}`;
}

function Card({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="text-display-md text-ink">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Details({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 font-sans sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-body-sm text-muted">{row.label}</dt>
          <dd className="font-bold break-words text-ink">{row.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

// --- create a sign-in account ------------------------------------------------------------------

function AccountForm({
  member,
  onDone,
}: {
  member: StaffMember;
  onDone: (message: string) => void;
}) {
  const roles = useRoles();
  const create = useCreateAccount(member.id);
  const [role, setRole] = useState("");
  const [email, setEmail] = useState(Boolean(member.email));
  const [sms, setSms] = useState(true);
  const [twoStep, setTwoStep] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const options = (roles.data ?? []).filter((item) => item.kind === "staff");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!role) {
      setError("Choose a role.");
      return;
    }
    setError(undefined);
    create.mutate(
      { role, send_email: email, send_sms: sms, require_two_step: twoStep },
      { onSuccess: () => onDone(`Invitation sent to ${member.full_name}.`) },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {create.isError && (
          <Alert tone="danger" role="alert">
            {create.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Field label="Role" required error={error}>
          {(control) => (
            <NativeSelect
              {...control}
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              <option value="">Choose a role…</option>
              {options.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="flex flex-col gap-3">
          <Checkbox
            checked={email}
            disabled={!member.email}
            onChange={(event) => setEmail(event.target.checked)}
            label="Send invitation by email"
            description={member.email ? member.email : "Add an email address to send it by email."}
          />
          <Checkbox
            checked={sms}
            onChange={(event) => setSms(event.target.checked)}
            label="Send invitation by SMS"
            description={member.phone}
          />
          <Checkbox
            checked={twoStep}
            onChange={(event) => setTwoStep(event.target.checked)}
            label="Require two-step verification"
          />
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={create.isPending} loadingText="Sending…">
          <Send aria-hidden="true" /> Send invitation
        </Button>
      </DialogFooter>
    </form>
  );
}

// --- the profile ---------------------------------------------------------------------------------

function Header({
  member,
  onStatus,
  onMessage,
}: {
  member: StaffMember;
  onStatus: (status: StatusChange["status"]) => void;
  onMessage: (message: string) => void;
}) {
  const { can, account } = useSession();
  const router = useRouter();
  const reset = useUserAction();
  const status = rowStatus(member);
  const self = member.account?.id === account.id;
  const canEdit = can("staff", "edit");
  const facts = [
    member.staff_id,
    member.department?.name ?? member.staff_type_label,
    member.date_joined ? `Joined ${monthYear(member.date_joined)}` : "",
  ].filter(Boolean);

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface-raised">
      <KenteStripe size="sm" />
      <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-start">
        <div className="flex flex-col items-start gap-2">
          <PhotoAvatar
            name={member.full_name}
            colorKey={member.id}
            src={member.photo}
            className="size-24 text-display-md"
          />
          {canEdit && (
            <PhotoControls kind="staff" id={member.id} hasPhoto={Boolean(member.photo)} />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-display-xl text-ink">
            {[member.title, member.full_name].filter(Boolean).join(" ")}
          </h1>
          <p className="flex flex-wrap items-center gap-2 font-sans text-body text-ink-soft">
            {facts.join(" · ")}
            <Badge tone={status.tone}>{status.label}</Badge>
            {member.class_teacher_of.map((item) => (
              <Badge key={item.id} tone="accent">{`Class teacher · ${item.name}`}</Badge>
            ))}
          </p>
          {reset.isError && (
            <Alert tone="danger" role="alert">
              {reset.error.message || FALLBACK_ERROR}
            </Alert>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          {can("messages", "create") && member.account && !self && (
            <Button asChild variant="outline">
              <Link href="/messages">
                <MessageSquare aria-hidden="true" /> Message
              </Link>
            </Button>
          )}
          {can("users", "edit") && member.account?.status === "active" && !self && (
            <Button
              variant="outline"
              loading={reset.isPending}
              loadingText="Sending…"
              onClick={() =>
                reset.mutate(
                  { id: member.account?.id ?? "", action: "reset-password" },
                  {
                    onSuccess: () =>
                      onMessage(`${member.full_name} has been sent a password reset.`),
                  },
                )
              }
            >
              <KeyRound aria-hidden="true" /> Reset password
            </Button>
          )}
          {canEdit && member.status !== "former" && (
            <Button asChild variant="brand">
              <Link href={`/staff/${member.id}/edit`}>
                <Pencil aria-hidden="true" /> Edit
              </Link>
            </Button>
          )}
          {canEdit && !self && (
            <DropdownMenu>
              <DropdownMenuTrigger className="hover-tint inline-flex size-12 items-center justify-center rounded-lg border border-field bg-surface-raised text-ink">
                <Ellipsis aria-hidden="true" className="size-5" />
                <span className="sr-only">More actions</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {member.status === "active" && (
                  <DropdownMenuItem onSelect={() => onStatus("on_leave")}>
                    <CalendarOff aria-hidden="true" /> Mark as on leave
                  </DropdownMenuItem>
                )}
                {member.status !== "active" && (
                  <DropdownMenuItem onSelect={() => onStatus("active")}>
                    <RotateCcw aria-hidden="true" />{" "}
                    {member.status === "former" ? "Bring back" : "Back from leave"}
                  </DropdownMenuItem>
                )}
                {member.status !== "former" && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem tone="danger" onSelect={() => onStatus("former")}>
                      <UserRoundX aria-hidden="true" /> Mark as former staff
                    </DropdownMenuItem>
                  </>
                )}
                {member.status !== "former" && (
                  <DropdownMenuItem onSelect={() => router.push(`/staff/${member.id}/edit`)}>
                    <Pencil aria-hidden="true" /> Edit details
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </section>
  );
}

function TeachingTable({ member }: { member: StaffMember }) {
  const led = new Set(member.class_teacher_of.map((item) => item.id));
  if (member.teaching.length === 0 && member.class_teacher_of.length === 0) {
    return <p className="font-sans text-body-sm text-muted">No classes or subjects yet.</p>;
  }
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[30rem] border-collapse text-left font-sans text-body-sm">
        <caption className="sr-only">{`What ${member.full_name} teaches`}</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className="px-3 py-3 font-bold">
              Class
            </th>
            <th scope="col" className="px-3 py-3 font-bold">
              Subject
            </th>
            <th scope="col" className="px-3 py-3 text-right font-bold">
              Periods / week
            </th>
          </tr>
        </thead>
        <tbody>
          {member.teaching.map((row) => (
            <tr
              key={`${row.school_class.id}-${row.subject.id}`}
              className="border-b border-line last:border-0"
            >
              <th scope="row" className="px-3 py-3.5 font-bold text-ink">
                {row.school_class.name}
              </th>
              <td className="px-3 py-3.5 text-ink-soft">
                {row.subject.name}
                {led.has(row.school_class.id) ? " · class teacher" : ""}
              </td>
              <td className="px-3 py-3.5 text-right text-ink-soft tabular-nums">
                {row.periods_per_week}
              </td>
            </tr>
          ))}
          {member.class_teacher_of
            .filter((item) => !member.teaching.some((row) => row.school_class.id === item.id))
            .map((item) => (
              <tr key={`led-${item.id}`} className="border-b border-line last:border-0">
                <th scope="row" className="px-3 py-3.5 font-bold text-ink">
                  {item.name}
                </th>
                <td className="px-3 py-3.5 text-ink-soft">Class teacher</td>
                <td className="px-3 py-3.5 text-right text-ink-soft">—</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function AccessCard({
  member,
  full,
  onCreate,
}: {
  member: StaffMember;
  full?: boolean;
  onCreate: () => void;
}) {
  const { can, account } = useSession();
  const [now] = useState(() => new Date());
  const canTweak =
    can("users", "edit") &&
    can("roles", "edit") &&
    member.account !== null &&
    member.account.id !== account.id &&
    member.role !== null &&
    member.role.key !== "super_admin";
  if (!member.account || !member.role) {
    return (
      <Card id="access-heading" title="Access">
        <p className="font-sans text-body-sm text-ink-soft">
          {member.full_name} has a staff record but no sign-in account.
        </p>
        {can("users", "create") && member.status !== "former" && (
          <div>
            <Button variant="outline" onClick={onCreate}>
              <Send aria-hidden="true" /> Invite to sign in
            </Button>
          </div>
        )}
      </Card>
    );
  }
  const effective = member.permissions?.effective ?? {};
  const modules = Object.entries(effective).filter(([, actions]) => actions.length > 0);
  const tweaks =
    Object.keys(member.permissions?.extra ?? {}).length +
    Object.keys(member.permissions?.removed ?? {}).length;
  return (
    <Card id="access-heading" title="Access">
      <dl className="grid grid-cols-2 gap-4 font-sans">
        <div>
          <dt className="text-body-sm text-muted">Role</dt>
          <dd className="font-bold text-ink">{member.role.name}</dd>
        </div>
        <div>
          <dt className="text-body-sm text-muted">Account</dt>
          <dd className="font-bold text-ink">
            {member.account.status === "invited"
              ? "Invited, not joined yet"
              : member.account.status === "suspended"
                ? "Suspended"
                : "Active"}
          </dd>
        </div>
        <div>
          <dt className="text-body-sm text-muted">Last active</dt>
          <dd className="font-bold text-ink">
            {member.account.last_active_at ? stamp(member.account.last_active_at, now) : "—"}
          </dd>
        </div>
        {tweaks > 0 && (
          <div>
            <dt className="text-body-sm text-muted">Changes to the role</dt>
            <dd className="font-bold text-ink">
              {tweaks === 1 ? "1 module" : `${tweaks} modules`}
            </dd>
          </div>
        )}
      </dl>
      {full && (
        <div className="flex flex-col gap-2">
          <h3 className="font-sans text-body font-bold text-ink">What they can do</h3>
          {modules.length === 0 ? (
            <p className="font-sans text-body-sm text-muted">Nothing yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line font-sans text-body-sm">
              {modules.map(([module, actions]) => (
                <li key={module} className="flex flex-wrap justify-between gap-3 py-2.5">
                  <span className="font-semibold text-ink">{MODULE_LABELS[module] ?? module}</span>
                  <span className="text-ink-soft">
                    {actions
                      .map((action) => action.charAt(0).toUpperCase() + action.slice(1))
                      .join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {canTweak && <PermissionsButton member={member} />}
          <p className="font-sans text-caption text-muted">
            Change the role in Settings → Users; change what the role can do in Settings → Roles &
            permissions{canTweak ? ", or for this person only above" : ""}.
          </p>
        </div>
      )}
    </Card>
  );
}

function Profile({ id }: { id: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const member = useStaffMember(id);
  const [changing, setChanging] = useState<StatusChange | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { can } = useSession();
  // Staff files: the people who keep personnel records (they can edit staff).
  const tabs = TABS.filter(
    (item) =>
      (item.key !== "documents" || (can("documents") && can("staff", "edit"))) &&
      (item.key !== "timetable" || can("timetable")) &&
      (item.key !== "activity" || can("audit_log")),
  );
  const wanted = params.get("tab");
  const tab: Tab = tabs.find((item) => item.key === wanted)?.key ?? "overview";
  const saved = params.get("saved");

  if (member.isPending) {
    return (
      <div role="status" aria-label="Loading" className="flex flex-col gap-6">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  if (member.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t open this staff member">
        {member.error.message}
      </Alert>
    );
  }
  const data = member.data;
  const contract = CONTRACTS.find((item) => item.value === data.contract)?.label ?? "";
  const savedText =
    saved === "invited"
      ? `${data.full_name} is added, and their invitation to sign in is on its way.`
      : saved === "added"
        ? `${data.full_name} is added. Invite them to sign in any time from Access & role.`
        : null;

  return (
    <div className="flex flex-col gap-6">
      {savedText && (
        <Alert tone="success" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{savedText}</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => router.replace(pathname, { scroll: false })}
            >
              Dismiss
            </Button>
          </div>
        </Alert>
      )}
      <div role="status" className={message ? "" : "sr-only"}>
        {message && <Alert tone="success">{message}</Alert>}
      </div>
      <Header
        member={data}
        onMessage={setMessage}
        onStatus={(status) => {
          setMessage(null);
          setChanging({ id: data.id, name: data.full_name, status });
        }}
      />
      <nav aria-label="Staff profile" className="tab-strip">
        <ul className="flex min-w-max gap-2">
          {tabs
            .filter(
              (item) =>
                (item.key !== "timetable" || data.staff_type === "teaching") &&
                (item.key !== "activity" || data.account !== null),
            )
            .map((item) => (
              <li key={item.key}>
                <Link
                  href={item.key === "overview" ? `/staff/${id}` : `/staff/${id}?tab=${item.key}`}
                  scroll={false}
                  aria-current={item.key === tab ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                    item.key === tab
                      ? "border-accent font-bold text-ink"
                      : "border-transparent text-muted hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
        </ul>
      </nav>

      {tab === "overview" && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card id="personal-heading" title="Personal & employment">
              <Details
                rows={[
                  { label: "Phone", value: data.phone },
                  { label: "Email", value: data.email },
                  { label: "Qualification", value: data.qualification },
                  { label: "Position", value: data.position },
                  { label: "Contract", value: contract },
                  { label: "Date joined", value: day(data.date_joined) },
                  { label: "Ghana Card", value: data.ghana_card_number },
                  { label: "SSNIT", value: data.ssnit_number },
                  { label: "Date of birth", value: day(data.date_of_birth) },
                ]}
              />
            </Card>
            <Card
              id="load-heading"
              title="Teaching load"
              aside={
                <span className="font-sans text-body-sm text-muted">
                  {`${data.load.periods} periods per week · ${data.load.classes} classes`}
                </span>
              }
            >
              <TeachingTable member={data} />
            </Card>
          </div>
          <AccessCard member={data} onCreate={() => setCreating(true)} />
        </div>
      )}
      {tab === "teaching" && (
        <Card
          id="load-heading"
          title="Classes & subjects"
          aside={
            <span className="font-sans text-body-sm text-muted">{`${data.load.subjects} subjects · ${data.load.periods} periods per week`}</span>
          }
        >
          <TeachingTable member={data} />
        </Card>
      )}
      {tab === "access" && <AccessCard member={data} full onCreate={() => setCreating(true)} />}
      {tab === "documents" && <ProfileDocuments owner="staff" id={data.id} name={data.full_name} />}
      {tab === "timetable" && data.staff_type === "teaching" && <StaffWeek staffId={data.id} />}
      {tab === "activity" && data.account && (
        <StaffActivity accountId={data.account.id} name={data.full_name} />
      )}

      <StatusDialog
        change={changing}
        onOpenChange={(open) => {
          if (!open) setChanging(null);
        }}
        onDone={setMessage}
      />
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent
          size="sm"
          title={`Invite ${data.full_name} to sign in`}
          description="They get a link to choose a password. It works for 72 hours."
        >
          {creating && (
            <AccountForm
              member={data}
              onDone={(text) => {
                setMessage(text);
                setCreating(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Staff profile (05/10). */
export function StaffProfilePage({ id }: { id: string }) {
  return (
    <RequiresAccess module="staff">
      <Profile id={id} />
    </RequiresAccess>
  );
}
