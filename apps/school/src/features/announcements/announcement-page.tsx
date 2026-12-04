"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

import { useAnnouncement, useMarkAnnouncementRead, type Announcement } from "./api";
import { Post, RemoveDialog } from "./announcements-page";

/**
 * One announcement, on its own page: where the bell and notification emails link to
 * (/announcements/<id>). Opening it marks it read.
 */
export function AnnouncementPage({ id }: { id: string }) {
  const { can, account } = useSession();
  const router = useRouter();
  const announcement = useAnnouncement(id);
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const office = account.role.data_scope === "all" && can("announcements", "create");

  const item = announcement.data;
  const unread = item !== undefined && item.status === "sent" && !item.read;
  const { mutate: mark } = useMarkAnnouncementRead();
  useEffect(() => {
    if (unread) mark(id);
  }, [unread, id, mark]);

  const missing = announcement.error instanceof ApiError && announcement.error.status === 404;

  return (
    <>
      <PageHeader eyebrow="Communication / Announcements" title={item?.title ?? "Announcement"} />
      <RequiresAccess module="announcements">
        <div className="flex max-w-3xl flex-col gap-5">
          <Link
            href="/announcements"
            className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> All announcements
          </Link>
          {announcement.isPending ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : announcement.isError ? (
            <Alert
              tone={missing ? "info" : "danger"}
              role="alert"
              title={missing ? "This announcement isn’t available" : "We couldn’t load it"}
            >
              {missing
                ? "It may have been removed, or it wasn’t sent to you."
                : announcement.error.message}
            </Alert>
          ) : (
            <Post
              item={announcement.data}
              canRemove={office}
              onRemove={() => setRemoving(item ?? null)}
            />
          )}
        </div>
      </RequiresAccess>
      <RemoveDialog
        item={removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        onDone={() => router.push("/announcements")}
      />
    </>
  );
}
