import type { Metadata } from "next";
import { Suspense } from "react";

import { SignInForm } from "@/features/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  // The form reads ?next= and ?ended= (useSearchParams needs a Suspense boundary).
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
