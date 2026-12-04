"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Skeleton } from "@repo/ui/skeleton";
import { Archive, ArrowLeft, ExternalLink, Play, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { ArchiveDialog, PurgeDialog, UnarchiveDialog } from "@/features/backups/dialogs";
import { SchoolBackupsCard } from "@/features/backups/school-backups-card";
import { ChangePlanDialog } from "@/features/billing/change-plan-dialog";
import { CreateInvoiceDialog } from "@/features/billing/create-invoice-dialog";
import { longDate, parseDay } from "@/lib/format";

import {
  useReactivateSchool,
  useSchool,
  useSchoolOptions,
  useStartProvisioning,
  type SchoolDetail,
} from "./api";
import { EditDetailsDialog, EditModulesDialog } from "./edit-dialogs";
import {
  DatabaseCard,
  DetailsCard,
  InvoicesCard,
  ModulesCard,
  SubscriptionCard,
} from "./school-cards";
import { SchoolMark } from "./school-mark";
import { planBadge, SCHOOL_TONES, SUSPEND_REASON_LABELS } from "./statuses";
import { SuspendDialog } from "./suspend-dialog";
import { AdminsCard, ExtendDialog, SupportCard, UsageCard } from "./support-cards";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function provisioningPath(id: string): string {
  return `/schools/${id}/provisioning`;
}

const SUSPENDABLE = new Set(["trial", "active", "read_only"]);
/** Schools whose backups are worth showing: they have (or had) a database. */
const HAS_DATABASE = new Set(["trial", "active", "read_only", "suspended", "archived"]);

function ReactivateDialog({
  school,
  open,
  onOpenChange,
}: {
  school: SchoolDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const reactivate = useReactivateSchool(school.id);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reactivate.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        size="sm"
        title={`Lift the suspension of ${school.name}?`}
        description="Staff, parents and students can sign in again straight away."
      >
        <DialogBody>
          {reactivate.isError && (
            <Alert tone="danger" role="alert">
              {reactivate.error.message}
            </Alert>
          )}
          <p className="font-sans text-body-sm text-ink">
            The school goes back to the status it had before: trial, active or read-only.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="brand"
            loading={reactivate.isPending}
            loadingText="Reactivating…"
            onClick={() => reactivate.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            Reactivate school
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Header({
  school,
  onSuspend,
  onReactivate,
  onArchive,
  onUnarchive,
  onPurge,
}: {
  school: SchoolDetail;
  onSuspend: () => void;
  onReactivate: () => void;
  onArchive: () => void;
  onUnarchive: () => void;
  onPurge: () => void;
}) {
  const { can, staff } = useSession();
  // Archiving, unarchiving and purging are for Platform Super Admins (Phase 11).
  const superAdmin = staff.role === "super_admin";
  const plan = planBadge(school.subscription?.plan_label ?? null);
  const manage = can("schools.manage");
  const servable =
    school.status === "trial" || school.status === "active" || school.status === "read_only";

  return (
    <section
      aria-labelledby="school-title"
      className="overflow-hidden rounded-2xl border border-line bg-surface-raised"
    >
      <KenteStripe size="sm" />
      <div className="flex flex-wrap items-center justify-between gap-5 p-6">
        <div className="flex min-w-0 items-center gap-5">
          <SchoolMark name={school.name} size="lg" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 id="school-title" className="text-display-lg text-ink">
              {school.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-sans text-body-sm text-muted">
              {servable ? (
                <a
                  href={`https://${school.address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-success underline underline-offset-2"
                >
                  {school.address}
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <span>{school.address}</span>
              )}
              <span aria-hidden="true">·</span>
              <span>Tenant ID {school.tenant_id}</span>
              <Badge tone={SCHOOL_TONES[school.status]}>{school.status_label}</Badge>
              {plan && <Badge tone={plan.tone}>{plan.label}</Badge>}
            </div>
          </div>
        </div>
        {manage && (
          <div className="flex flex-wrap gap-3">
            {SUSPENDABLE.has(school.status) && (
              <Button variant="outline" className="text-danger" onClick={onSuspend}>
                Suspend
              </Button>
            )}
            {superAdmin &&
              school.status === "suspended" &&
              school.database.status === "healthy" && (
                <Button variant="outline" onClick={onArchive}>
                  <Archive aria-hidden="true" /> Archive
                </Button>
              )}
            {school.status === "suspended" && (
              <Button variant="brand" onClick={onReactivate}>
                <RotateCcw aria-hidden="true" /> Reactivate
              </Button>
            )}
            {superAdmin && school.status === "archived" && (
              <>
                <Button variant="outline" className="text-danger" onClick={onPurge}>
                  <Trash2 aria-hidden="true" /> Delete for good
                </Button>
                <Button variant="brand" onClick={onUnarchive}>
                  <RotateCcw aria-hidden="true" /> Unarchive
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function StatusBanner({ school }: { school: SchoolDetail }) {
  const router = useRouter();
  const { can } = useSession();
  const start = useStartProvisioning(school.id);

  if (school.status === "draft") {
    return (
      <Alert tone="info" title="Saved as a draft">
        <div className="flex flex-col items-start gap-3">
          <p>Nothing has been created yet: no database, no admin account, no invitation.</p>
          {can("schools.manage") && (
            <Button
              size="sm"
              loading={start.isPending}
              loadingText="Starting…"
              onClick={() =>
                start.mutate(undefined, {
                  onSuccess: () => router.push(provisioningPath(school.id)),
                })
              }
            >
              <Play aria-hidden="true" /> Create school &amp; database
            </Button>
          )}
          {start.isError && <p role="alert">{start.error.message}</p>}
        </div>
      </Alert>
    );
  }
  if (school.status === "provisioning" || school.status === "failed") {
    return (
      <Alert
        tone={school.status === "failed" ? "danger" : "warning"}
        title={school.status === "failed" ? "Setup stopped at a step" : "Being set up"}
      >
        <Link href={provisioningPath(school.id)} className="font-bold underline underline-offset-2">
          {school.status === "failed" ? "See what went wrong and retry" : "Watch the progress"}
        </Link>
      </Alert>
    );
  }
  if (school.status === "archived") {
    return (
      <Alert tone="info" title="Archived">
        The school’s database was removed after a final, checked backup. Unarchive brings it back
        from that backup, suspended. Its backups can be deleted for good 90 days after archiving.
      </Alert>
    );
  }
  if (school.database.status === "restoring") {
    return (
      <Alert tone="warning" title="Being restored">
        The school shows “We’re updating…” until the restore finishes.{" "}
        <Link
          href={`/backups?view=restores&school=${school.id}`}
          className="font-bold underline underline-offset-2"
        >
          Follow the restore
        </Link>
      </Alert>
    );
  }
  if (school.status === "suspended" && school.suspension) {
    const { reason, message, until } = school.suspension;
    return (
      <Alert tone="warning" title="Suspended">
        <p>
          {SUSPEND_REASON_LABELS[reason] ?? reason}
          {until ? ` · until ${longDate(parseDay(until))}` : " · until someone lifts it"}
        </p>
        {message && <p className="mt-1">Sign-in page says: “{message}”</p>}
      </Alert>
    );
  }
  return null;
}

function SchoolView({ id }: { id: string }) {
  const { can } = useSession();
  const school = useSchool(id);
  const options = useSchoolOptions();
  const [dialog, setDialog] = useState<
    | "suspend"
    | "reactivate"
    | "modules"
    | "details"
    | "plan"
    | "invoice"
    | "archive"
    | "unarchive"
    | "purge"
    | "extend"
    | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);
  const close = (open: boolean) => {
    if (!open) setDialog(null);
  };

  if (school.isPending) {
    return (
      <div role="status" aria-label="Loading the school" className="flex flex-col gap-6">
        <Skeleton className="h-36 rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (school.isError) {
    const missing = school.error instanceof ApiError && school.error.status === 404;
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <BackLink />
        <Alert
          tone="danger"
          role="alert"
          title={missing ? "That school doesn’t exist" : "We couldn’t load the school"}
        >
          {missing ? "Find it in the list instead." : school.error.message}
        </Alert>
      </div>
    );
  }

  const data = school.data;
  const billing = can("billing.view") || can("billing.manage");
  return (
    <>
      <BackLink />
      <div className="flex flex-col gap-6">
        <Header
          school={data}
          onSuspend={() => {
            setNotice(null);
            setDialog("suspend");
          }}
          onReactivate={() => setDialog("reactivate")}
          onArchive={() => {
            setNotice(null);
            setDialog("archive");
          }}
          onUnarchive={() => setDialog("unarchive")}
          onPurge={() => setDialog("purge")}
        />
        {notice && (
          <Alert tone="success" role="status">
            {notice}
          </Alert>
        )}
        <StatusBanner school={data} />
        {data.onboarding_request && can("onboarding.view") && (
          <p className="font-sans text-body-sm text-muted">
            Created from join request{" "}
            <Link
              href={`/onboarding/requests/${data.onboarding_request.id}`}
              className="font-semibold text-success underline underline-offset-2"
            >
              {data.onboarding_request.reference}
            </Link>
          </p>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-2">
          <SubscriptionCard
            school={data}
            onChangePlan={() => setDialog("plan")}
            onIssueInvoice={() => setDialog("invoice")}
            onExtend={() => setDialog("extend")}
          />
          <DatabaseCard school={data} />
          <ModulesCard
            school={data}
            modules={options.data?.optional_modules}
            onEdit={() => setDialog("modules")}
          />
          <DetailsCard
            school={data}
            schoolTypes={options.data?.school_types}
            onEdit={() => setDialog("details")}
          />
          <SupportCard school={data} />
          <AdminsCard school={data} />
        </div>
        <UsageCard school={data} />
        {billing && <InvoicesCard schoolId={data.id} />}
        {can("databases.manage") && HAS_DATABASE.has(data.status) && (
          <SchoolBackupsCard schoolId={data.id} />
        )}
      </div>

      <SuspendDialog
        school={data}
        open={dialog === "suspend"}
        onOpenChange={close}
        onSuspended={() =>
          setNotice(`${data.name} is suspended. Everyone who was signed in has been signed out.`)
        }
      />
      <ReactivateDialog school={data} open={dialog === "reactivate"} onOpenChange={close} />
      <ArchiveDialog
        school={data}
        open={dialog === "archive"}
        onOpenChange={close}
        onArchiving={() =>
          setNotice(
            `Archiving ${data.name}: a final backup, a check of it, then the database is removed. This takes a few minutes; the status changes to Archived when it’s done.`,
          )
        }
      />
      <UnarchiveDialog school={data} open={dialog === "unarchive"} onOpenChange={close} />
      <PurgeDialog school={data} open={dialog === "purge"} onOpenChange={close} />
      <ChangePlanDialog
        school={{ id: data.id, name: data.name }}
        open={dialog === "plan"}
        onOpenChange={close}
      />
      <CreateInvoiceDialog
        school={{ id: data.id, name: data.name }}
        open={dialog === "invoice"}
        onOpenChange={close}
      />
      <ExtendDialog
        school={{ id: data.id, name: data.name }}
        open={dialog === "extend"}
        onOpenChange={close}
      />
      {options.data && (
        <>
          <EditModulesDialog
            school={data}
            modules={options.data.optional_modules}
            open={dialog === "modules"}
            onOpenChange={close}
          />
          <EditDetailsDialog
            school={data}
            schoolTypes={options.data.school_types}
            open={dialog === "details"}
            onOpenChange={close}
          />
        </>
      )}
    </>
  );
}

function BackLink() {
  return (
    <Link
      href="/schools"
      className="mb-5 inline-flex min-h-11 items-center gap-2 font-sans text-body-sm font-bold text-success"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Schools
    </Link>
  );
}

/** Screen 02/06: one school, its subscription, database, modules and invoices. */
export function SchoolPage({ id }: { id: string }) {
  return (
    <RequiresPermission permission="schools.view" title="School">
      {UUID.test(id) ? (
        <SchoolView id={id} />
      ) : (
        <div className="flex max-w-xl flex-col gap-4">
          <BackLink />
          <Alert tone="danger" role="alert" title="That school doesn’t exist">
            Find it in the list instead.
          </Alert>
        </div>
      )}
    </RequiresPermission>
  );
}
