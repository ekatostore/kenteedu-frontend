import type { Metadata } from "next";
import { Suspense } from "react";

import { AuditLogPage } from "@/features/settings/audit-log-page";

export const metadata: Metadata = { title: "Audit log · Settings" };

export default function Page() {
  return (
    <Suspense>
      <AuditLogPage />
    </Suspense>
  );
}
