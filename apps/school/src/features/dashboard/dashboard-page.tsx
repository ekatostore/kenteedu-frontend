"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Skeleton } from "@repo/ui/skeleton";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useSession } from "@/features/auth/session";
import { ReadOnlyCard } from "@/features/billing/read-only-card";

import { AdminDashboard } from "./admin-dashboard";
import { useDashboard } from "./api";
import { ParentDashboard } from "./parent-dashboard";
import { StudentDashboard } from "./student-dashboard";
import { TeacherDashboard } from "./teacher-dashboard";
import { Welcome } from "./welcome";

function Loading() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="flex flex-col gap-6">
      <Skeleton className="h-52 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-36 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const child = params.get("child") ?? "";
  const dashboard = useDashboard(child);

  if (dashboard.isPending) return <Loading />;
  if (dashboard.isError) {
    return (
      <div className="flex flex-col gap-6">
        <Welcome />
        <Alert tone="danger" role="alert" title="We couldn’t load your dashboard">
          <div className="flex flex-col items-start gap-3">
            <p>{dashboard.error.message}</p>
            <Button size="sm" variant="outline" onClick={() => void dashboard.refetch()}>
              Try again
            </Button>
          </div>
        </Alert>
      </div>
    );
  }
  const data = dashboard.data;
  switch (data.kind) {
    case "admin":
      return <AdminDashboard data={data} />;
    case "teacher":
      return <TeacherDashboard data={data} />;
    case "student":
      return <StudentDashboard data={data} />;
    case "parent":
      return (
        <ParentDashboard
          data={data}
          onChild={(id) =>
            router.replace(`${pathname}?child=${encodeURIComponent(id)}`, { scroll: false })
          }
        />
      );
  }
}

/**
 * The dashboard (04/01–05). While the school is read-only (09/09), renewing comes first for
 * those who manage the subscription; teachers and parents keep their dashboard (the banner
 * says changes are paused).
 */
export function DashboardPage() {
  const { account, can } = useSession();
  if (account.school.read_only && can("settings", "edit")) return <ReadOnlyCard />;
  return <Dashboard />;
}
