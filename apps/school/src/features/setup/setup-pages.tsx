"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Spinner } from "@repo/ui/spinner";
import { useRouter } from "next/navigation";
import { useEffect, type ComponentType } from "react";

import { useSetupState } from "./api";
import { ClassesStep } from "./classes-step";
import { ModulesStep } from "./modules-step";
import { ProfileStep } from "./profile-step";
import { ReviewStep } from "./review-step";
import { stepByKey, stepPath, type StepKey } from "./steps";
import { TeamStep } from "./team-step";
import { YearStep } from "./year-step";

const PAGES: Record<StepKey, ComponentType> = {
  profile: ProfileStep,
  academic_year: YearStep,
  modules: ModulesStep,
  classes: ClassesStep,
  team: TeamStep,
  review: ReviewStep,
};

/** /setup/<step>: one step of the wizard. */
export function SetupStep({ step }: { step: StepKey }) {
  const Page = PAGES[step];
  return <Page />;
}

/** /setup: picks up where the school left off. */
export function SetupStart() {
  const router = useRouter();
  const state = useSetupState();
  const current = state.data ? (stepByKey(state.data.current_step)?.key ?? "profile") : null;

  useEffect(() => {
    if (current) router.replace(stepPath(current));
  }, [current, router]);

  if (state.isError) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
        <div className="flex max-w-md flex-col items-start gap-4">
          <Alert tone="danger" role="alert" title="We couldn’t open setup">
            {state.error.message}
          </Alert>
          <Button variant="outline" onClick={() => void state.refetch()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface">
      <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
        <Spinner /> Opening setup…
      </p>
    </main>
  );
}
