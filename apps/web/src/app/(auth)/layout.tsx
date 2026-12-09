import type { ReactNode } from "react";

import { SkipLink } from "@/components/layout/skip-link";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <SkipLink />
      <AuthShell>{children}</AuthShell>
    </>
  );
}
