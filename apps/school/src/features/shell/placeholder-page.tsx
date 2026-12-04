"use client";

import { PageHeader } from "@repo/ui/page-header";

import { useSession } from "@/features/auth/session";

import { ComingSoon, ModuleOff, NoPermission } from "./status-pages";

/**
 * A page whose screens come in a later stage. It already checks access, so the sidebar's
 * links, the 403 page (03/14) and the module-off page (03/15) all work today.
 * `modules`: any of them with "view" opens the page (Settings has four parts).
 */
export function PlaceholderPage({ title, modules }: { title: string; modules: string[] }) {
  const { access } = useSession();
  const states = modules.map((module) => access(module));
  if (modules.length > 0 && !states.includes("allowed")) {
    const first = modules[0] ?? "";
    return states.every((state) => state === "module_off") ? (
      <ModuleOff module={first} />
    ) : (
      <NoPermission module={first} />
    );
  }
  return (
    <>
      <PageHeader title={title} />
      <ComingSoon title={`${title} is on its way`} />
    </>
  );
}
