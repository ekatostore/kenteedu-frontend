import type { Metadata } from "next";
import { Suspense } from "react";

import { UsersPage } from "@/features/settings/users-page";

export const metadata: Metadata = { title: "Users · Settings" };

export default function Page() {
  return (
    <Suspense>
      <UsersPage />
    </Suspense>
  );
}
