import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfilePage } from "@/features/profile/profile-page";

export const metadata: Metadata = { title: "My profile" };

export default function Page() {
  return (
    <Suspense>
      <ProfilePage />
    </Suspense>
  );
}
