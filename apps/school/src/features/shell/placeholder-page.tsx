"use client";

import { PageHeader } from "@repo/ui/page-header";

import { useSession } from "@/features/auth/session";

import { ComingSoon, ModuleOff, NoPermission } from "./status-pages";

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
