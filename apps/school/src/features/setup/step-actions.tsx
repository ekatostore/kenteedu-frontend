"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import { BackButton } from "./setup-shell";
import { around, stepPath, type StepKey } from "./steps";

export type SaveKind = "draft" | "continue";

/**
 * Every step's "Save as draft" and "Continue". `save` does the step's own checks and the
 * API call, and resolves false when it stopped to show a problem. Continue then goes to the
 * next step; a draft stays and says it's saved.
 */
export function useStepSave(step: StepKey, save: (kind: SaveKind) => Promise<boolean>) {
  const router = useRouter();
  const [busy, setBusy] = useState<SaveKind | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(kind: SaveKind) {
    setBusy(kind);
    setNotice(null);
    setProblem(null);
    try {
      const ok = await save(kind);
      if (!ok) return;
      if (kind === "draft") {
        setNotice("Saved as a draft. Come back to it any time.");
        return;
      }
      const { next } = around(step);
      if (next) router.push(stepPath(next.key));
    } catch (error) {
      setProblem(error instanceof ApiError ? error.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  return { busy, notice, problem, setProblem, run };
}

export function StepActions({
  step,
  save,
  continueLabel = "Continue",
}: {
  step: StepKey;
  save: ReturnType<typeof useStepSave>;
  continueLabel?: string;
}) {
  return (
    <>
      <BackButton step={step} />
      <div
        role="status"
        className={save.notice ? "font-sans text-body-sm text-success" : "sr-only"}
      >
        {save.notice}
      </div>
      <Button
        variant="ghost"
        className="text-success"
        loading={save.busy === "draft"}
        loadingText="Saving…"
        disabled={save.busy !== null}
        onClick={() => void save.run("draft")}
      >
        Save as draft
      </Button>
      <Button
        loading={save.busy === "continue"}
        loadingText="Saving…"
        disabled={save.busy !== null}
        onClick={() => void save.run("continue")}
      >
        {continueLabel}
      </Button>
    </>
  );
}

/** The problem from the last save, above the step's cards. */
export function SaveProblem({ problem }: { problem: string | null }) {
  if (!problem) return null;
  return (
    <Alert tone="danger" role="alert" title="That didn’t save">
      {problem}
    </Alert>
  );
}
