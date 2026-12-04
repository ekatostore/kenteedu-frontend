"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import {
  Ellipsis,
  KeyRound,
  LockKeyholeOpen,
  Plus,
  RotateCcw,
  UserCog,
  UserRoundX,
} from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { dayMonth } from "@/lib/format";

import {
  useResendInvitation,
  useTeam,
  type Invitation,
  type Member,
  type MemberAction,
  type Team,
} from "./api";
import { InviteDialog } from "./invite-dialog";
import { ChangeRoleDialog, MemberActionDialog, RevokeInvitationDialog } from "./member-dialogs";
import { lastActive, roleTone, rowActions, type RowAction } from "./members";

const MENU: Record<RowAction, { label: string; icon: ReactNode; danger?: boolean }> = {
  "change-role": { label: "Change role", icon: <UserCog aria-hidden="true" /> },
  "reset-two-step": { label: "Reset 2-step", icon: <KeyRound aria-hidden="true" /> },
  unlock: { label: "Unlock", icon: <LockKeyholeOpen aria-hidden="true" /> },
  deactivate: { label: "Deactivate", icon: <UserRoundX aria-hidden="true" />, danger: true },
  reactivate: { label: "Reactivate", icon: <RotateCcw aria-hidden="true" /> },
};

function RowMenu({
  member,
  actions,
  onChoose,
}: {
  member: Member;
  actions: RowAction[];
  onChoose: (action: RowAction) => void;
}) {
  if (actions.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">Actions for {member.full_name}</span>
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

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle text-body-sm text-ink";

function MembersTable({
  team,
  selfId,
  manage,
  now,
  onChoose,
}: {
  team: Team;
  selfId: string;
  manage: boolean;
  now: Date;
  onChoose: (member: Member, action: RowAction) => void;
}) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
        <caption className="sr-only">Platform team members</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              Member
            </th>
            <th scope="col" className={th}>
              Role
            </th>
            <th scope="col" className={th}>
              Can do
            </th>
            <th scope="col" className={th}>
              2-step
            </th>
            <th scope="col" className={th}>
              Last active
            </th>
            {manage && (
              <th scope="col" className={th}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {team.members.map((member) => (
            <tr
              key={member.id}
              className={`border-b border-line last:border-0 ${member.is_active ? "" : "opacity-70"}`}
            >
              <td className={td}>
                <div className="flex items-center gap-3">
                  <Avatar name={member.full_name} colorKey={member.id} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {member.full_name}
                      {member.id === selfId && <Badge tone="info">You</Badge>}
                      {!member.is_active && <Badge tone="neutral">Deactivated</Badge>}
                      {member.is_active && member.locked && <Badge tone="danger">Locked</Badge>}
                    </p>
                    <p className="truncate text-caption text-muted">{member.email}</p>
                  </div>
                </div>
              </td>
              <td className={td}>
                <Badge tone={roleTone(member.role)}>{member.role_label}</Badge>
              </td>
              <td className={`${td} text-ink-soft`}>{member.can_do}</td>
              <td className={td}>
                <Badge tone={member.two_step_enabled ? "success" : "warning"}>
                  {member.two_step_enabled ? "On" : "Not set up"}
                </Badge>
              </td>
              <td className={`${td} whitespace-nowrap`}>
                {member.last_active_at ? (
                  <time dateTime={member.last_active_at}>
                    {lastActive(member.last_active_at, now)}
                  </time>
                ) : (
                  "Never"
                )}
              </td>
              {manage && (
                <td className={`${td} text-right`}>
                  <RowMenu
                    member={member}
                    actions={rowActions(member, selfId, team.members)}
                    onChoose={(action) => onChoose(member, action)}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Invitations({
  invitations,
  manage,
  onRevoke,
  onResent,
}: {
  invitations: Invitation[];
  manage: boolean;
  onRevoke: (invitation: Invitation) => void;
  onResent: (invitation: Invitation) => void;
}) {
  const resend = useResendInvitation();
  if (invitations.length === 0) return null;
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader>
        <CardTitle>Waiting to join</CardTitle>
      </CardHeader>
      {resend.isError && (
        <Alert tone="danger" role="alert">
          {resend.error.message}
        </Alert>
      )}
      <ul className="flex flex-col divide-y divide-line font-sans">
        {invitations.map((invitation) => (
          <li
            key={invitation.id}
            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={invitation.full_name} colorKey={invitation.email} />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-body-sm font-semibold text-ink">
                  {invitation.full_name}
                  <Badge tone={roleTone(invitation.role)}>{invitation.role_label}</Badge>
                </p>
                <p className="truncate text-caption text-muted">
                  {invitation.email}
                  {invitation.invited_by ? ` · invited by ${invitation.invited_by}` : ""}
                  {` on ${dayMonth(new Date(invitation.created_at))}`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {invitation.expired ? (
                <Badge tone="danger">Link expired</Badge>
              ) : (
                <span className="text-caption text-muted">
                  Link works until {dayMonth(new Date(invitation.expires_at))}
                </span>
              )}
              {manage && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={resend.isPending && resend.variables === invitation.id}
                    loadingText="Sending…"
                    onClick={() =>
                      resend.mutate(invitation.id, { onSuccess: (sent) => onResent(sent) })
                    }
                  >
                    {invitation.expired ? "Send a new link" : "Resend"}
                    <span className="sr-only">{` to ${invitation.full_name}`}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    onClick={() => onRevoke(invitation)}
                  >
                    Revoke
                    <span className="sr-only">{` ${invitation.full_name}’s invitation`}</span>
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TeamContent() {
  const { staff, can } = useSession();
  const manage = can("team.manage");
  const team = useTeam();
  const [now] = useState(() => new Date());
  const [inviting, setInviting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [changing, setChanging] = useState<Member | null>(null);
  const [acting, setActing] = useState<{ member: Member; action: MemberAction } | null>(null);
  const [revoking, setRevoking] = useState<Invitation | null>(null);

  const sent = (invitation: Invitation) =>
    setNotice(
      `We’ve emailed ${invitation.full_name} (${invitation.email}) a link to join. It works until ${dayMonth(new Date(invitation.expires_at))}.`,
    );

  function choose(member: Member, action: RowAction) {
    setNotice(null);
    if (action === "change-role") setChanging(member);
    else setActing({ member, action });
  }

  return (
    <>
      <PageHeader
        eyebrow="Platform / Team & access"
        title="Team & access"
        description="People who run the KenteEdu platform. They are separate from school users."
        actions={
          manage &&
          team.data && (
            <Button onClick={() => setInviting(true)}>
              <Plus aria-hidden="true" /> Invite team member
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-6">
        <div role="status" className={notice ? "" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        {!manage && (
          <Alert tone="info">Only a Platform Super Admin can invite people or change access.</Alert>
        )}

        {team.isPending && (
          <div role="status" aria-label="Loading the team" className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-16 rounded-lg" />
            ))}
          </div>
        )}
        {team.isError && (
          <Alert tone="danger" role="alert" title="We couldn’t load the team">
            {team.error.message}
          </Alert>
        )}
        {team.data && (
          <>
            <Card aria-label="Team members">
              <MembersTable
                team={team.data}
                selfId={staff.id}
                manage={manage}
                now={now}
                onChoose={choose}
              />
            </Card>
            <Invitations
              invitations={team.data.invitations}
              manage={manage}
              onRevoke={setRevoking}
              onResent={sent}
            />
          </>
        )}

        <Alert tone="info">
          Support staff can only sign in to a school when the school admin has allowed support
          access, and every session is recorded in that school’s audit log.
        </Alert>
      </div>

      {team.data && (
        <>
          <InviteDialog
            open={inviting}
            onOpenChange={setInviting}
            roles={team.data.roles}
            members={team.data.members}
            onInvited={sent}
          />
          <ChangeRoleDialog
            member={changing}
            roles={team.data.roles}
            onOpenChange={(open) => !open && setChanging(null)}
          />
        </>
      )}
      <MemberActionDialog target={acting} onOpenChange={(open) => !open && setActing(null)} />
      <RevokeInvitationDialog
        invitation={revoking}
        onOpenChange={(open) => !open && setRevoking(null)}
      />
    </>
  );
}

/** Screen 02/10. Everyone with team.view sees the team; only the Super Admin changes it. */
export function TeamPage() {
  return (
    <RequiresPermission permission="team.view" title="Team & access">
      <TeamContent />
    </RequiresPermission>
  );
}
