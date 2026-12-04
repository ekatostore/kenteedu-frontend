"use client";

import { ApiError } from "@repo/api";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { useSaveTeam, useTeamStep, type TeamStep as TeamStepData } from "./api";
import { StepCard, StepError, StepFrame, StepLoading } from "./setup-shell";
import { SaveProblem, StepActions, useStepSave } from "./step-actions";
import {
  emptyRow,
  teamErrorsFromApi,
  teamInput,
  validateTeam,
  type TeamErrors,
  type TeamRow,
} from "./team-form";

const TITLE = "Invite your team";
const MAX_ROWS = 50;

function TeamForm({ data }: { data: TeamStepData }) {
  const save = useSaveTeam();
  const [rows, setRows] = useState<TeamRow[]>(() =>
    data.rows.length > 0
      ? data.rows.map(({ full_name, identifier, role }) => ({ full_name, identifier, role }))
      : [emptyRow(), emptyRow(), emptyRow()],
  );
  const [errors, setErrors] = useState<TeamErrors>({});
  const roleKeys = data.roles.map((role) => role.key);

  const change = (index: number, field: keyof TeamRow, value: string) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  function removeRow(index: number) {
    setRows((current) => {
      const next = current.filter((_, i) => i !== index);
      return next.length > 0 ? next : [emptyRow()];
    });
    setErrors({});
  }

  const step = useStepSave("team", async (kind) => {
    const found = validateTeam(rows, roleKeys);
    setErrors(found);
    if (Object.keys(found).length > 0) return false;
    const input = teamInput(rows);
    try {
      await save.mutateAsync({ rows: input.rows, draft: kind === "draft" });
      return true;
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fromApi = teamErrorsFromApi(failure.fieldErrors, input.positions);
        if (Object.keys(fromApi).length > 0) {
          setErrors(fromApi);
          return false;
        }
      }
      throw failure;
    }
  });

  const invited = teamInput(rows).rows.length;
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <StepFrame
      step="team"
      title={TITLE}
      lead="Add the people who’ll help run the school. They get their invitation when you launch — nobody is contacted before then."
      footer={
        <StepActions
          step="team"
          save={step}
          continueLabel={invited === 0 ? "Skip for now" : "Continue"}
        />
      }
    >
      <SaveProblem problem={step.problem ?? (hasErrors ? "Check the highlighted rows." : null)} />

      <StepCard
        id="people-heading"
        title="People to invite"
        lead="Use an email address or a Ghana phone number. Invitations by phone come as an SMS."
        action={
          rows.length < MAX_ROWS && (
            <Button variant="outline" size="sm" onClick={() => setRows([...rows, emptyRow()])}>
              <Plus aria-hidden="true" /> Add a person
            </Button>
          )
        }
      >
        <ol className="flex flex-col gap-3">
          {rows.map((row, index) => {
            const problems = errors[index] ?? {};
            const number = index + 1;
            return (
              <li
                // Rows have no id until launch; their place in the list is who they are.
                key={index}
                className="grid gap-4 rounded-xl border border-line p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14rem_auto] md:items-start"
              >
                <Field label={`Full name, person ${number}`} error={problems.full_name}>
                  {(control) => (
                    <Input
                      {...control}
                      autoComplete="off"
                      value={row.full_name}
                      onChange={(event) => change(index, "full_name", event.target.value)}
                    />
                  )}
                </Field>
                <Field label={`Email or phone, person ${number}`} error={problems.identifier}>
                  {(control) => (
                    <Input
                      {...control}
                      autoComplete="off"
                      placeholder="name@school.edu.gh or 024 000 0000"
                      value={row.identifier}
                      onChange={(event) => change(index, "identifier", event.target.value)}
                    />
                  )}
                </Field>
                <Field label={`Role, person ${number}`} error={problems.role}>
                  {(control) => (
                    <NativeSelect
                      {...control}
                      value={row.role}
                      onChange={(event) => change(index, "role", event.target.value)}
                    >
                      <option value="">Choose a role…</option>
                      {data.roles.map((role) => (
                        <option key={role.key} value={role.key}>
                          {role.name}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
                <div className="flex md:pt-7">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-danger"
                    aria-label={`Remove person ${number}`}
                    onClick={() => removeRow(index)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
        <p aria-live="polite" className="font-sans text-body-sm text-muted">
          {invited === 1
            ? "1 person will be invited at launch."
            : `${invited} people will be invited at launch.`}
        </p>
      </StepCard>

      <StepCard
        id="roles-heading"
        title="Roles"
        lead="What each role can do. Change the permissions any time in Settings → Roles & permissions."
      >
        <dl className="grid gap-3 md:grid-cols-2">
          {data.roles.map((role) => (
            <div key={role.key} className="rounded-xl bg-surface-subtle p-4 font-sans">
              <dt className="text-body-sm font-bold text-ink">{role.name}</dt>
              {role.description && (
                <dd className="mt-1 text-caption text-ink-soft">{role.description}</dd>
              )}
            </div>
          ))}
        </dl>
      </StepCard>
    </StepFrame>
  );
}

/** Step 5 (03/07): the people to invite when the school launches. */
export function TeamStep() {
  const team = useTeamStep();
  if (team.isPending) return <StepLoading step="team" title={TITLE} />;
  if (team.isError) {
    return (
      <StepError
        step="team"
        title={TITLE}
        message={team.error.message}
        onRetry={() => void team.refetch()}
      />
    );
  }
  return <TeamForm data={team.data} />;
}
