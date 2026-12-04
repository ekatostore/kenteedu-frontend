"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { NativeSelect } from "@repo/ui/native-select";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/forms";

import { useAssign, useTransition, type Person, type RequestDetail } from "./api";
import { STAGE_LABELS, type Stage } from "./stages";

/** What to say when a change didn't go through. A 409 means the page was out of date. */
export function changeError(error: unknown): string {
  if (error instanceof ApiError && error.code === "stage_changed") {
    return `${error.message} We’ve loaded the latest, so check it before trying again.`;
  }
  return error instanceof ApiError ? error.message || FALLBACK_ERROR : FALLBACK_ERROR;
}

export interface OwnerStageCardProps {
  request: RequestDetail;
  /** Everyone who handles onboarding: the people a request can be given to. */
  team: Person[];
  /** Declining needs a reason, so it opens the dialog instead of moving straight away. */
  onDecline: () => void;
}

export function OwnerStageCard({ request, team, onDecline }: OwnerStageCardProps) {
  const { staff, can } = useSession();
  const manage = can("onboarding.manage");
  const assign = useAssign(request.id);
  const transition = useTransition(request.id);
  const mine = request.owner?.id === staff.id;

  const people = team.filter((person): person is { id: string; full_name: string } => !!person.id);
  // Someone who no longer handles onboarding can still own an older request.
  if (request.owner?.id && !people.some((person) => person.id === request.owner?.id)) {
    people.push({ id: request.owner.id, full_name: request.owner.full_name });
  }

  const stages: { stage: Stage; label: string }[] = [
    { stage: request.stage, label: request.stage_label },
    ...request.next_stages,
  ];

  function changeStage(value: string) {
    const to = value as Stage;
    if (to === request.stage) return;
    if (to === "declined") {
      onDecline();
      return;
    }
    transition.mutate({ to, expected: request.stage });
  }

  const error = assign.error ?? transition.error;

  return (
    <Card aria-labelledby="owner-heading">
      <CardHeader>
        <CardTitle id="owner-heading">Owner &amp; stage</CardTitle>
      </CardHeader>

      {manage ? (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="request-owner" className="text-label text-ink-soft">
                Owner
              </label>
              <NativeSelect
                id="request-owner"
                value={request.owner?.id ?? ""}
                disabled={assign.isPending}
                onChange={(event) => {
                  transition.reset();
                  assign.mutate(event.target.value || null);
                }}
              >
                <option value="">Unassigned</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.id === staff.id ? `${person.full_name} (you)` : person.full_name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="request-stage" className="text-label text-ink-soft">
                Stage
              </label>
              <NativeSelect
                id="request-stage"
                value={request.stage}
                disabled={transition.isPending || stages.length === 1}
                onChange={(event) => {
                  assign.reset();
                  changeStage(event.target.value);
                }}
              >
                {stages.map((option) => (
                  <option key={option.stage} value={option.stage}>
                    {option.stage === "declined" ? `${option.label}…` : option.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {!mine && (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              loading={assign.isPending}
              loadingText="Assigning…"
              onClick={() => {
                transition.reset();
                assign.mutate("me");
              }}
            >
              Assign to me
            </Button>
          )}

          {error && (
            <Alert tone="danger" role="alert">
              {changeError(error)}
            </Alert>
          )}
        </div>
      ) : (
        <dl className="grid gap-4 font-sans sm:grid-cols-2">
          <div>
            <dt className="text-caption text-muted">Owner</dt>
            <dd className="text-body-sm font-semibold text-ink">
              {request.owner?.full_name ?? "Unassigned"}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Stage</dt>
            <dd className="text-body-sm font-semibold text-ink">{STAGE_LABELS[request.stage]}</dd>
          </div>
        </dl>
      )}
    </Card>
  );
}
