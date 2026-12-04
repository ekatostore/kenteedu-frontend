"use client";

import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Check } from "lucide-react";
import { useState } from "react";

import { useModulesStep, useSaveModules, type ModuleState } from "./api";
import { StepCard, StepError, StepFrame, StepLoading } from "./setup-shell";
import { SaveProblem, StepActions, useStepSave } from "./step-actions";

const TITLE = "Choose your modules";

function ModulesForm({ data }: { data: ModuleState }) {
  const save = useSaveModules();
  const [enabled, setEnabled] = useState(
    () => new Set(data.optional.filter((item) => item.enabled).map((item) => item.id)),
  );

  function toggle(id: string, on: boolean) {
    setEnabled((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const step = useStepSave("modules", async (kind) => {
    // Keep the catalogue's order, so the saved list reads the same as the screen.
    const ids = data.optional.filter((item) => enabled.has(item.id)).map((item) => item.id);
    await save.mutateAsync({ enabled: ids, draft: kind === "draft" });
    return true;
  });

  const count = data.optional.filter((item) => enabled.has(item.id)).length;

  return (
    <StepFrame
      step="modules"
      title={TITLE}
      lead="The core of the school runs on every plan. Turn on the extras you need now — you can change them any time in Settings."
      footer={<StepActions step="modules" save={step} />}
    >
      <SaveProblem problem={step.problem} />

      <StepCard
        id="core-heading"
        title="Always included"
        lead="These are part of every school and can’t be turned off."
      >
        <ul className="flex flex-wrap gap-2">
          {data.core.map((name) => (
            <li
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 font-sans text-label text-success-ink"
            >
              <Check aria-hidden="true" className="size-4" />
              {name}
            </li>
          ))}
        </ul>
      </StepCard>

      <StepCard
        id="optional-heading"
        title="Optional modules"
        lead="Each one adds menus, permissions and, sometimes, a role for the people who run it."
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={count === data.optional.length}
              onClick={() => setEnabled(new Set(data.optional.map((item) => item.id)))}
            >
              Select all
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={count === 0}
              onClick={() => setEnabled(new Set())}
            >
              Clear
            </Button>
          </div>
        }
      >
        <ul className="grid gap-3 md:grid-cols-2">
          {data.optional.map((item) => {
            const on = enabled.has(item.id);
            const id = `module-${item.id}`;
            return (
              <li
                key={item.id}
                className={cn(
                  "relative flex flex-col gap-2 rounded-xl border p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
                  on ? "border-success bg-success-soft/40" : "border-line bg-surface-raised",
                )}
              >
                <div className="flex items-start gap-3">
                  <input
                    id={id}
                    type="checkbox"
                    checked={on}
                    aria-describedby={`${id}-about`}
                    onChange={(event) => toggle(item.id, event.target.checked)}
                    className="mt-0.5 size-5 shrink-0 cursor-pointer accent-success focus-visible:outline-none"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1 font-sans">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={id}
                        className="cursor-pointer text-body-sm font-bold text-ink after:absolute after:inset-0"
                      >
                        {item.label}
                      </label>
                      {item.badge && <Badge tone="accent">{item.badge}</Badge>}
                    </div>
                    <div id={`${id}-about`} className="flex flex-col gap-1">
                      {item.description && (
                        <p className="text-caption text-ink-soft">{item.description}</p>
                      )}
                      {item.adds && (
                        <p className="text-caption text-muted">{`Adds: ${item.adds}`}</p>
                      )}
                      {item.roles.length > 0 && (
                        <p className="text-caption text-muted">{`Roles: ${item.roles.join(", ")}`}</p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </StepCard>

      <p
        aria-live="polite"
        className="rounded-xl bg-surface-subtle px-4 py-3 font-sans text-body-sm text-ink-soft"
      >
        {`${data.core.length} core modules and ${count} of ${data.optional.length} optional modules will be on.`}
      </p>
    </StepFrame>
  );
}

/** Step 3 (03/05): the optional modules (fees, messaging, library…). */
export function ModulesStep() {
  const modules = useModulesStep();
  if (modules.isPending) return <StepLoading step="modules" title={TITLE} />;
  if (modules.isError) {
    return (
      <StepError
        step="modules"
        title={TITLE}
        message={modules.error.message}
        onRetry={() => void modules.refetch()}
      />
    );
  }
  return <ModulesForm data={modules.data} />;
}
