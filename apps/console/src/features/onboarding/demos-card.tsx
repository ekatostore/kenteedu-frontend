"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Video } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { clock, shortDay } from "@/lib/format";

import { useCancelDemo, type Demo } from "./api";
import { changeError } from "./owner-stage-card";

function DemoRow({ demo, requestId }: { demo: Demo; requestId: string }) {
  const { can } = useSession();
  const cancel = useCancelDemo(requestId);
  const [confirming, setConfirming] = useState(false);
  const [now] = useState(() => Date.now());
  const scheduled = demo.status === "scheduled";
  const upcoming = scheduled && Date.parse(demo.starts_at) > now;

  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 font-sans first:pt-0 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-body-sm font-bold text-ink">
            {demo.method_label} · {shortDay(demo.starts_at)}, {clock(demo.starts_at)}–
            {clock(demo.ends_at)}
          </p>
          <p className="text-caption text-muted">
            {demo.host ? `With ${demo.host.full_name}` : "No host"}
            {demo.school_notified ? " · school notified" : ""}
          </p>
          {demo.meeting_link && (
            <a
              href={demo.meeting_link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 text-caption font-semibold text-success underline underline-offset-2"
            >
              <Video aria-hidden="true" className="size-4" /> Meeting link
            </a>
          )}
        </div>
        <Badge tone={scheduled ? (upcoming ? "info" : "neutral") : "neutral"}>
          {scheduled && !upcoming ? "Held" : demo.status_label}
        </Badge>
      </div>

      {upcoming && can("onboarding.manage") && (
        <div className="flex flex-wrap items-center gap-3">
          {confirming ? (
            <>
              <p className="text-body-sm text-ink">Cancel this demo?</p>
              <Button
                variant="danger"
                size="sm"
                loading={cancel.isPending}
                loadingText="Cancelling…"
                onClick={() => cancel.mutate(demo.id, { onSuccess: () => setConfirming(false) })}
              >
                Cancel demo
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
              Cancel demo…
            </Button>
          )}
        </div>
      )}
      {cancel.isError && (
        <Alert tone="danger" role="alert">
          {changeError(cancel.error)}
        </Alert>
      )}
    </li>
  );
}

/** Demos booked for this request (02/16 creates them). Upcoming ones first. */
export function DemosCard({ demos, requestId }: { demos: Demo[]; requestId: string }) {
  if (demos.length === 0) return null;
  const sorted = [...demos].sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  return (
    <Card aria-labelledby="demos-heading">
      <CardHeader>
        <CardTitle id="demos-heading">Demos</CardTitle>
      </CardHeader>
      <ul className="flex flex-col">
        {sorted.map((demo) => (
          <DemoRow key={demo.id} demo={demo} requestId={requestId} />
        ))}
      </ul>
    </Card>
  );
}
