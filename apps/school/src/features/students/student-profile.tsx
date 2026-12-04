"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Skeleton } from "@repo/ui/skeleton";
import {
  CircleCheck,
  Ellipsis,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  UserRoundX,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { StudentIncidents } from "@/features/discipline/discipline-page";
import { StudentVisits } from "@/features/health/health-page";
import { ProfileDocuments } from "@/features/documents/document-list";
import { StudentBoarding } from "@/features/hostel/student-tab";
import { StudentItems } from "@/features/inventory/student-tab";
import { PhotoAvatar, PhotoControls } from "@/features/photos/photo";
import { RequiresAccess } from "@/features/shell/status-pages";
import { StudentRides } from "@/features/transport/riders";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth, longDate } from "@/lib/format";

import {
  useInviteGuardian,
  useReportCard,
  useStudent,
  useStudentAttendance,
  useUpdateLink,
  useUpdateStudent,
  type GuardianLink,
  type ReportCard,
  type Student,
  type StudentAttendance,
} from "./api";
import { STATUS_TONE } from "./filters";
import { LeaveDialog, RestoreDialog, type LeavingStudent } from "./leave-dialog";
import { EditLinkDialog, LinkGuardianDialog, UnlinkDialog } from "./link-dialogs";

const TABS = [
  { key: "overview", label: "Overview", module: "students" },
  { key: "guardians", label: "Guardians", module: "guardians" },
  { key: "attendance", label: "Attendance", module: "attendance" },
  { key: "results", label: "Results", module: "report_cards" },
  { key: "discipline", label: "Discipline", module: "discipline" },
  { key: "health", label: "Sick bay", module: "health" },
  { key: "bus", label: "Bus", module: "transport" },
  { key: "hostel", label: "Hostel", module: "hostel" },
  { key: "items", label: "Items", module: "inventory" },
  { key: "documents", label: "Documents", module: "documents" },
] as const;

type Tab = (typeof TABS)[number]["key"];

/** A tab shows with its module's permission; attendance and results also need the class
 * teacher's access (a subject teacher sees the profile and guardians only). */
function shows(
  tab: (typeof TABS)[number],
  can: (module: string, action?: "view" | "create" | "edit" | "delete" | "export") => boolean,
  access: Student["access"],
  isFamily = false,
): boolean {
  if (!can(tab.module)) return false;
  if (tab.key === "attendance") return access.attendance;
  if (tab.key === "results") return access.results;
  // Student files: the office (who can edit documents) and the family.
  if (tab.key === "documents") return can("documents", "edit") || isFamily;
  return true;
}

/** "14 Mar 2013". */
function day(value: string | null): string {
  if (!value) return "—";
  return `${dayMonth(value)} ${value.slice(0, 4)}`;
}

function score(value: number | null): string {
  if (value === null) return "—";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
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

function leavingFrom(student: Student): LeavingStudent {
  return {
    id: student.id,
    full_name: student.full_name,
    admission_number: student.admission_number,
    class_name: student.school_class?.name ?? "",
  };
}

// --- header -------------------------------------------------------------------------------------

function Header({
  student,
  onLeave,
  onRestore,
  onEnroll,
  enrolling,
}: {
  student: Student;
  onLeave: () => void;
  onRestore: () => void;
  onEnroll: () => void;
  enrolling: boolean;
}) {
  const { can } = useSession();
  const router = useRouter();
  const live = student.status === "active" || student.status === "pending";
  const left = student.status === "transferred" || student.status === "withdrawn";
  const canEdit = can("students", "edit");
  const facts = [
    student.admission_number,
    student.school_class?.name,
    student.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : "",
    student.age !== null ? `${student.age} yrs` : "",
  ].filter(Boolean);

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface-raised">
      <KenteStripe size="sm" />
      <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
        <div className="flex flex-col items-start gap-2">
          <PhotoAvatar
            name={student.full_name}
            colorKey={student.id}
            src={student.photo}
            className="size-24 text-display-md"
          />
          {can("students", "edit") && (
            <PhotoControls kind="students" id={student.id} hasPhoto={Boolean(student.photo)} />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-display-xl text-ink">{student.full_name}</h1>
            <p className="flex flex-wrap items-center gap-2 font-sans text-body text-ink-soft">
              {facts.join(" · ")}
              <Badge tone={STATUS_TONE[student.status] ?? "neutral"}>
                {student.status_label || student.status}
              </Badge>
              {student.house && <Badge tone="accent">{student.house}</Badge>}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {can("messages", "create") && student.guardians.length > 0 && (
              <Button asChild variant="outline">
                <Link href="/messages">
                  <MessageSquare aria-hidden="true" /> Message guardian
                </Link>
              </Button>
            )}
            {canEdit && live && (
              <Button asChild variant="brand">
                <Link href={`/students/${student.id}/edit`}>
                  <Pencil aria-hidden="true" /> Edit profile
                </Link>
              </Button>
            )}
            {canEdit && student.status === "pending" && (
              <Button
                variant="outline"
                loading={enrolling}
                loadingText="Enrolling…"
                onClick={onEnroll}
              >
                <CircleCheck aria-hidden="true" /> Mark as enrolled
              </Button>
            )}
            {canEdit && (live || left) && (
              <DropdownMenu>
                <DropdownMenuTrigger className="hover-tint inline-flex size-12 items-center justify-center rounded-lg border border-field bg-surface-raised text-ink">
                  <Ellipsis aria-hidden="true" className="size-5" />
                  <span className="sr-only">More actions</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {left && (
                    <DropdownMenuItem onSelect={onRestore}>
                      <RotateCcw aria-hidden="true" /> Restore
                    </DropdownMenuItem>
                  )}
                  {live && (
                    <>
                      <DropdownMenuItem
                        onSelect={() => router.push(`/students/${student.id}/edit`)}
                      >
                        <Pencil aria-hidden="true" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem tone="danger" onSelect={onLeave}>
                        <UserRoundX aria-hidden="true" /> Transfer or withdraw
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Tabs({ current, id, access }: { current: Tab; id: string; access: Student["access"] }) {
  const { account, can } = useSession();
  return (
    <nav aria-label="Student profile" className="tab-strip">
      <ul className="flex min-w-max gap-2">
        {TABS.filter((tab) => shows(tab, can, access, account.role.kind !== "staff")).map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.key === "overview" ? `/students/${id}` : `/students/${id}?tab=${tab.key}`}
              scroll={false}
              aria-current={tab.key === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                tab.key === current
                  ? "border-accent font-bold text-ink"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// --- results and attendance ----------------------------------------------------------------------

function ResultsTable({ card }: { card: ReportCard }) {
  if (card.subjects.length === 0) {
    return <p className="font-sans text-body-sm text-muted">No scores this term yet.</p>;
  }
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left font-sans text-body-sm">
        <caption className="sr-only">{`${card.term.name} results by subject`}</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className="px-3 py-3 font-bold">
              Subject
            </th>
            <th scope="col" className="px-3 py-3 text-right font-bold">
              {`Class score (${card.weights.class})`}
            </th>
            <th scope="col" className="px-3 py-3 text-right font-bold">
              {`Exam (${card.weights.exam})`}
            </th>
            <th scope="col" className="px-3 py-3 text-right font-bold">
              Total
            </th>
            <th scope="col" className="px-3 py-3 text-right font-bold">
              Grade
            </th>
          </tr>
        </thead>
        <tbody>
          {card.subjects.map((row) => (
            <tr key={row.subject.id} className="border-b border-line last:border-0">
              <th scope="row" className="px-3 py-3.5 font-bold text-ink">
                {row.subject.name}
                {!row.approved && (
                  <span className="ms-2 text-caption font-normal text-muted">(not approved)</span>
                )}
              </th>
              <td className="px-3 py-3.5 text-right text-ink-soft tabular-nums">
                {score(row.class_part)}
              </td>
              <td className="px-3 py-3.5 text-right text-ink-soft tabular-nums">
                {score(row.exam_part)}
              </td>
              <td className="px-3 py-3.5 text-right font-bold text-ink tabular-nums">
                {score(row.total)}
              </td>
              <td className="px-3 py-3.5 text-right">
                {row.grade ? <Badge tone="success">{row.grade}</Badge> : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ResultsCard({ id, full }: { id: string; full?: boolean }) {
  const card = useReportCard(id, true);
  return (
    <Card
      id="results-heading"
      title={card.data ? `${card.data.term.name} results` : "Results"}
      aside={
        card.data && (
          <Link
            href={`/report-cards?student=${encodeURIComponent(id)}`}
            className="font-sans text-body-sm font-bold text-success underline underline-offset-2"
          >
            Open report card
          </Link>
        )
      }
    >
      {card.isPending ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : card.isError ? (
        <p className="font-sans text-body-sm text-muted">
          {card.error.message || "No results this term."}
        </p>
      ) : (
        <>
          {full && (
            <dl className="grid grid-cols-2 gap-4 font-sans sm:grid-cols-3">
              <div>
                <dt className="text-body-sm text-muted">Average</dt>
                <dd className="font-bold text-ink">{score(card.data.average)}</dd>
              </div>
              <div>
                <dt className="text-body-sm text-muted">Position</dt>
                <dd className="font-bold text-ink">{card.data.position ?? "—"}</dd>
              </div>
              {card.data.attendance && (
                <div>
                  <dt className="text-body-sm text-muted">Attendance</dt>
                  <dd className="font-bold text-ink">{card.data.attendance.label}</dd>
                </div>
              )}
            </dl>
          )}
          <ResultsTable card={card.data} />
        </>
      )}
    </Card>
  );
}

const MARK_TONE: Record<string, "danger" | "warning" | "info" | "neutral"> = {
  absent: "danger",
  late: "warning",
  excused: "info",
};

function AttendanceFigures({ data }: { data: StudentAttendance }) {
  const present = data.counts.present ?? 0;
  const late = data.counts.late ?? 0;
  const absent = data.counts.absent ?? 0;
  const excused = data.counts.excused ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <p className="flex flex-wrap items-baseline gap-3">
        <span className="font-display text-display-xl text-ink">
          {data.rate === null ? "—" : `${data.rate}%`}
        </span>
        <span className="font-sans text-body text-ink-soft">{data.term.name}</span>
      </p>
      <dl className="grid grid-cols-2 gap-3 font-sans sm:grid-cols-4">
        {[
          ["Present", present, "bg-success-soft text-success-ink"],
          ["Late", late, "bg-warning-soft text-warning-ink"],
          ["Absent", absent, "bg-danger-soft text-danger-ink"],
          ["Excused", excused, "bg-info-soft text-info-ink"],
        ].map(([label, value, tone]) => (
          <div key={label as string} className={cn("rounded-xl px-4 py-3", tone as string)}>
            <dt className="text-caption">{label}</dt>
            <dd className="text-title font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="font-sans text-caption text-muted">
        Counts are registers marked. Excused marks don’t lower the rate.
      </p>
    </div>
  );
}

/** A student's attendance this term; also shown for each child on a parent's Attendance page. */
export function AttendanceCard({
  id,
  full,
  title = "Attendance",
}: {
  id: string;
  full?: boolean;
  title?: string;
}) {
  const attendance = useStudentAttendance(id, true);
  return (
    <Card id={`attendance-${id}`} title={title}>
      {attendance.isPending ? (
        <Skeleton className="h-32 rounded-xl" />
      ) : attendance.isError ? (
        <p className="font-sans text-body-sm text-muted">
          {attendance.error.message || FALLBACK_ERROR}
        </p>
      ) : (
        <>
          <AttendanceFigures data={attendance.data} />
          {full &&
            (attendance.data.recent.length === 0 ? (
              <p className="font-sans text-body-sm text-muted">
                No absences or late marks this term.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <h3 className="font-sans text-body font-bold text-ink">Absences and late marks</h3>
                <ul className="flex flex-col divide-y divide-line font-sans text-body-sm">
                  {attendance.data.recent.map((mark) => (
                    <li
                      key={`${mark.date}-${mark.session}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <span className="text-ink">
                        {longDate(mark.date)}
                        {mark.session && mark.session !== "morning" ? ` · ${mark.session}` : ""}
                        {mark.note ? ` · ${mark.note}` : ""}
                      </span>
                      <Badge tone={MARK_TONE[mark.status] ?? "neutral"}>
                        {mark.status.charAt(0).toUpperCase() + mark.status.slice(1)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </>
      )}
    </Card>
  );
}

// --- guardians -------------------------------------------------------------------------------------

function GuardianList({
  student,
  full,
  onMessage,
}: {
  student: Student;
  full?: boolean;
  onMessage: (message: string) => void;
}) {
  const { can } = useSession();
  const update = useUpdateLink(student.id);
  const invite = useInviteGuardian(student.id);
  const [linking, setLinking] = useState(false);
  const [editing, setEditing] = useState<GuardianLink | null>(null);
  const [unlinking, setUnlinking] = useState<GuardianLink | null>(null);
  const live = student.status === "active" || student.status === "pending";
  const canLink = can("guardians", "create") && live;
  const canEdit = can("guardians", "edit") && live;
  const canUnlink = can("guardians", "delete") && live;

  return (
    <Card
      id="guardians-heading"
      title="Guardians"
      aside={
        canLink && (
          <Button
            variant="ghost"
            size="sm"
            className="text-success"
            onClick={() => setLinking(true)}
          >
            <Plus aria-hidden="true" /> Link
          </Button>
        )
      }
    >
      {(update.isError || invite.isError) && (
        <Alert tone="danger" role="alert">
          {(update.error ?? invite.error)?.message || FALLBACK_ERROR}
        </Alert>
      )}
      {student.guardians.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">No guardians linked yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {student.guardians.map((link) => (
            <li key={link.id} className="flex flex-col gap-3 py-4 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 font-sans">
                  <Avatar name={link.guardian.full_name} colorKey={link.guardian.id} />
                  <div>
                    <p className="text-body font-bold text-ink">{link.guardian.full_name}</p>
                    <p className="text-body-sm text-ink-soft">
                      {[link.relationship, link.is_primary ? "Primary contact" : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink-soft">
                  {link.guardian.phone}
                  {link.can_pick_up && <Badge tone="success">Pickup</Badge>}
                  {full && (
                    <Badge tone={link.guardian.portal.status === "active" ? "success" : "neutral"}>
                      {link.guardian.portal.label}
                    </Badge>
                  )}
                </div>
              </div>
              {full && (
                <div className="flex flex-col gap-3 ps-13">
                  <p className="font-sans text-body-sm text-ink-soft">
                    {[
                      link.guardian.email,
                      link.guardian.occupation,
                      link.receives_invoices ? "Gets fee invoices" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "No other details"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {canEdit && !link.is_primary && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={update.isPending && update.variables?.id === link.id}
                        onClick={() =>
                          update.mutate(
                            { id: link.id, is_primary: true },
                            {
                              onSuccess: () =>
                                onMessage(`${link.guardian.full_name} is now the primary contact.`),
                            },
                          )
                        }
                      >
                        <Star aria-hidden="true" /> Make primary
                      </Button>
                    )}
                    {canEdit && (
                      <Button size="sm" variant="outline" onClick={() => setEditing(link)}>
                        <Pencil aria-hidden="true" /> Edit
                      </Button>
                    )}
                    {canEdit && link.guardian.portal.status !== "active" && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={invite.isPending && invite.variables === link.guardian.id}
                        onClick={() =>
                          invite.mutate(link.guardian.id, {
                            onSuccess: () =>
                              onMessage(`Portal invitation sent to ${link.guardian.full_name}.`),
                          })
                        }
                      >
                        <Mail aria-hidden="true" />
                        {link.guardian.portal.status === "invited"
                          ? "Resend portal invite"
                          : "Invite to portal"}
                      </Button>
                    )}
                    {canUnlink && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger"
                        onClick={() => setUnlinking(link)}
                      >
                        <Trash2 aria-hidden="true" /> Unlink
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <LinkGuardianDialog
        open={linking}
        studentId={student.id}
        studentName={student.first_name}
        first={student.guardians.length === 0}
        onOpenChange={setLinking}
        onDone={onMessage}
      />
      <EditLinkDialog
        studentId={student.id}
        link={editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onDone={onMessage}
      />
      <UnlinkDialog
        studentId={student.id}
        studentName={student.first_name}
        link={unlinking}
        onOpenChange={(open) => {
          if (!open) setUnlinking(null);
        }}
        onDone={onMessage}
      />
    </Card>
  );
}

// --- the page -----------------------------------------------------------------------------------------

function Overview({
  student,
  onMessage,
}: {
  student: Student;
  onMessage: (message: string) => void;
}) {
  const { can } = useSession();
  const live = student.status === "active" || student.status === "pending";
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card
          id="personal-heading"
          title="Personal details"
          aside={
            can("students", "edit") &&
            live && (
              <Link
                href={`/students/${student.id}/edit`}
                className="font-sans text-body-sm font-bold text-success underline underline-offset-2"
              >
                Edit
              </Link>
            )
          }
        >
          <Details
            rows={[
              { label: "Date of birth", value: day(student.date_of_birth) },
              { label: "Nationality", value: student.nationality },
              { label: "Home language", value: student.home_languages },
              { label: "Religion", value: student.religion },
              { label: "Admission date", value: day(student.admission_date) },
              { label: "Previous school", value: student.previous_school },
              { label: "Address", value: student.address },
              { label: "Digital address", value: student.digital_address },
            ]}
          />
        </Card>
        {can("report_cards") && student.access.results && <ResultsCard id={student.id} />}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        {can("guardians") && <GuardianList student={student} onMessage={onMessage} />}
        {can("attendance") && student.access.attendance && <AttendanceCard id={student.id} />}
        {student.health && (
          <Card
            id="health-heading"
            title="Health summary"
            aside={<Badge tone="accent">Health module</Badge>}
          >
            <dl className="grid grid-cols-2 gap-4 font-sans">
              {[
                ["Blood group", student.health.blood_group || "Unknown"],
                ["Allergies", student.health.allergies || "None recorded"],
                ["Conditions", student.health.conditions || "None recorded"],
                ["Emergency", student.health.emergency_phone || "—"],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-body-sm text-muted">{label}</dt>
                  <dd className="font-bold break-words text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}
      </div>
    </div>
  );
}

function Profile({ id }: { id: string }) {
  const { account, can } = useSession();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const student = useStudent(id);
  const update = useUpdateStudent(id);
  const [leaving, setLeaving] = useState<LeavingStudent | null>(null);
  const [restoring, setRestoring] = useState<LeavingStudent | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const wanted = params.get("tab");
  const saved = params.get("saved");
  const access = student.data?.access ?? { attendance: false, results: false };
  const tab: Tab =
    TABS.find(
      (item) => item.key === wanted && shows(item, can, access, account.role.kind !== "staff"),
    )?.key ?? "overview";

  if (student.isPending) {
    return (
      <div role="status" aria-label="Loading student" className="flex flex-col gap-6">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }
  if (student.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t open this student">
        {student.error.message}
      </Alert>
    );
  }
  const data = student.data;
  const savedText =
    saved === "enrolled"
      ? `${data.full_name} is enrolled${data.school_class ? ` in ${data.school_class.name}` : ""}.`
      : saved === "draft"
        ? `${data.full_name} is saved as a draft (Pending). Finish the details, then mark them as enrolled.`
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
      {update.isError && (
        <Alert tone="danger" role="alert">
          {update.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      {data.leaving && (
        <Alert tone="info" title={`${data.status_label}: last day ${day(data.leaving.last_day)}`}>
          {[data.leaving.reason_label, data.leaving.new_school, data.leaving.note]
            .filter(Boolean)
            .join(" · ")}
          . The record is read-only until it’s restored.
        </Alert>
      )}
      <Header
        student={data}
        enrolling={update.isPending}
        onLeave={() => {
          setMessage(null);
          setLeaving(leavingFrom(data));
        }}
        onRestore={() => {
          setMessage(null);
          setRestoring(leavingFrom(data));
        }}
        onEnroll={() =>
          update.mutate(
            { status: "active" },
            { onSuccess: () => setMessage(`${data.full_name} is enrolled.`) },
          )
        }
      />
      <Tabs current={tab} id={id} access={data.access} />
      {tab === "overview" && <Overview student={data} onMessage={setMessage} />}
      {tab === "guardians" && <GuardianList student={data} full onMessage={setMessage} />}
      {tab === "attendance" && <AttendanceCard id={id} full />}
      {tab === "results" && <ResultsCard id={id} full />}
      {tab === "discipline" && <StudentIncidents studentId={id} name={data.full_name} />}
      {tab === "health" && <StudentVisits studentId={id} name={data.full_name} />}
      {tab === "bus" && <StudentRides studentId={id} name={data.full_name} />}
      {tab === "hostel" && <StudentBoarding studentId={id} name={data.full_name} />}
      {tab === "items" && <StudentItems studentId={id} name={data.full_name} />}
      {tab === "documents" && <ProfileDocuments owner="student" id={id} name={data.full_name} />}

      <LeaveDialog
        student={leaving}
        onOpenChange={(open) => {
          if (!open) setLeaving(null);
        }}
        onDone={setMessage}
      />
      <RestoreDialog
        student={restoring}
        onOpenChange={(open) => {
          if (!open) setRestoring(null);
        }}
        onDone={setMessage}
      />
    </div>
  );
}

/** Student profile (05/02): overview, guardians, attendance and results. */
export function StudentProfilePage({ id }: { id: string }) {
  return (
    <RequiresAccess module="students">
      <Profile id={id} />
    </RequiresAccess>
  );
}
