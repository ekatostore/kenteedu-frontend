import type { Metadata } from "next";
import { Suspense } from "react";

import { AcceptInvitationPage } from "@/features/auth/accept-invitation-page";

export const metadata: Metadata = { title: "Accept your invitation" };

export default function Page() {
  return (
    <Suspense>
      <AcceptInvitationPage />
    </Suspense>
  );
}
