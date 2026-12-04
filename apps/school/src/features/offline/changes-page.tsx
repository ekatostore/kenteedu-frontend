"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CloudUpload, Trash2 } from "lucide-react";
import { useState } from "react";

import { attendanceKeys, sheetSchema } from "@/features/attendance/api";
import { examKeys } from "@/features/exams/api";
import { cellText } from "@/features/exams/exams";
import { api, FALLBACK_ERROR } from "@/lib/api";
import { stamp } from "@/lib/format";

import { useOnline } from "./network";
import {
  changesText,
  conflictId,
  registerDifferences,
  resolveScores,
  type OutboxItem,
  type RegisterItem,
  type ScoresItem,
} from "./outbox";
import { drop, put } from "./store";
import { flush } from "./sync";
import { useOutbox } from "./use-outbox";

const card = "flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

const STATUS = {
  waiting: { label: "Waiting to send", tone: "info" },
  conflict: { label: "Choose what to keep", tone: "warning" },
  refused: { label: "Not sent", tone: "danger" },
} as const;

const LETTER: Record<string, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  excused: "Excused",
};

function useRefresh() {
  const client = useQueryClient();
  return (item: OutboxItem) => {
    if (item.kind === "register") {
      const { school_class, date, session } = item.body;
      void client.invalidateQueries({
        queryKey: attendanceKeys.sheet(school_class, date, session),
      });
    } else if (item.kind === "message") {
      void client.invalidateQueries({
        queryKey: ["school", "messages", "thread", item.conversation],
      });
    } else {
      const { school_class, subject, term = "" } = item.sheet;
      void client.invalidateQueries({ queryKey: examKeys.gradebook(school_class, subject, term) });
    }
  };
}

function Discard({ item }: { item: OutboxItem }) {
  const confirm = useConfirm();
  const refresh = useRefresh();
  return (
    <Button
      variant="ghost"
      className="text-danger"
      onClick={async () => {
        if (
          !(await confirm({
            title: `Delete “${item.label}” from this phone?`,
            description: "It won’t be sent.",
            confirmLabel: "Delete from this phone",
          }))
        )
          return;
        void drop(item.key).then(() => refresh(item));
      }}
    >
      <Trash2 aria-hidden="true" /> Delete from this phone
    </Button>
  );
}

function RegisterConflict({ item }: { item: RegisterItem }) {
  const client = useQueryClient();
  const refresh = useRefresh();
  const { school_class, date, session } = item.body;
  const server = useQuery({
    queryKey: ["school", "offline", "server-register", school_class, date, session],
    queryFn: ({ signal }) =>
      api.get("v1/attendance/register/", {
        query: { school_class, date, session },
        schema: sheetSchema,
        signal,
      }),
    retry: false,
  });

  if (server.isPending) return <Skeleton className="h-24 rounded-xl" />;
  if (server.isError)
    return (
      <Alert tone="danger" role="alert">
        {server.error.message || FALLBACK_ERROR}
      </Alert>
    );

  const differences = registerDifferences(item, server.data);
  return (
    <div className="flex flex-col gap-3">
      {differences.length === 0 ? (
        <p className="font-sans text-body-sm text-ink-soft">
          The marks are the same as the school’s now. Keep mine to send yours anyway.
        </p>
      ) : (
        <table className="w-full border-collapse text-left font-sans text-body-sm">
          <caption className="sr-only">Marks that differ</caption>
          <thead>
            <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
              <th scope="col" className="py-2 pe-3">
                Student
              </th>
              <th scope="col" className="py-2 pe-3">
                On this phone
              </th>
              <th scope="col" className="py-2">
                {`At school${server.data.register?.taken_by ? ` (${server.data.register.taken_by})` : ""}`}
              </th>
            </tr>
          </thead>
          <tbody>
            {differences.map((row) => (
              <tr key={row.student} className="border-b border-line last:border-0">
                <td className="py-2 pe-3 font-semibold text-ink">{row.student}</td>
                <td className="py-2 pe-3">{LETTER[row.mine] ?? row.mine}</td>
                <td className="py-2">{row.theirs ? (LETTER[row.theirs] ?? row.theirs) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() =>
            void put({ ...item, status: "waiting", force: true, problem: undefined }).then(() =>
              flush(client),
            )
          }
        >
          Keep mine
        </Button>
        <Button variant="outline" onClick={() => void drop(item.key).then(() => refresh(item))}>
          Keep the school’s
        </Button>
      </div>
    </div>
  );
}

function scoreText(score: { value: number | null; mark: string }) {
  return cellText(score) || "blank";
}

function ScoresConflict({ item }: { item: ScoresItem }) {
  const client = useQueryClient();
  const refresh = useRefresh();
  const conflicts = item.conflicts ?? [];
  const [choices, setChoices] = useState<Record<string, "mine" | "theirs">>({});

  async function save() {
    const next = resolveScores(item, choices);
    if (next) {
      await put(next);
      await flush(client);
    } else {
      await drop(item.key);
    }
    refresh(item);
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {conflicts.map((conflict) => {
          const id = conflictId(conflict);
          const choice = choices[id] ?? "theirs";
          return (
            <li key={id} className="rounded-xl border border-line p-3">
              <fieldset className="flex flex-col gap-2 font-sans text-body-sm">
                <legend className="font-semibold text-ink">
                  {`${conflict.student_name} · ${conflict.assessment_name}`}
                </legend>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name={id}
                    checked={choice === "mine"}
                    onChange={() => setChoices({ ...choices, [id]: "mine" })}
                  />
                  {`Mine: ${scoreText(conflict.yours)}`}
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name={id}
                    checked={choice === "theirs"}
                    onChange={() => setChoices({ ...choices, [id]: "theirs" })}
                  />
                  {`${conflict.by || "The school’s"}: ${scoreText(conflict.theirs)}${
                    conflict.at ? ` · ${stamp(conflict.at)}` : ""
                  }`}
                </label>
              </fieldset>
            </li>
          );
        })}
      </ul>
      <Button className="self-start" onClick={() => void save()}>
        Save my choices
      </Button>
    </div>
  );
}

function ItemCard({ item, online }: { item: OutboxItem; online: boolean }) {
  const client = useQueryClient();
  const status = STATUS[item.status];
  return (
    <li className={card}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-title text-ink">{item.label}</h2>
        <Badge tone={status.tone}>{status.label}</Badge>
        <span className="font-sans text-caption text-muted">
          {item.kind === "register"
            ? item.body.submit
              ? "Submitted register"
              : "Draft register"
            : item.kind === "message"
              ? `“${item.body.text.length > 60 ? `${item.body.text.slice(0, 59)}…` : item.body.text}”`
              : `${Object.keys(item.cells).length} ${
                  Object.keys(item.cells).length === 1 ? "score" : "scores"
                }`}
        </span>
      </div>
      {item.problem && item.status !== "waiting" && (
        <Alert tone={item.status === "conflict" ? "warning" : "danger"}>{item.problem}</Alert>
      )}
      {item.status === "conflict" && online && item.kind === "register" && (
        <RegisterConflict item={item} />
      )}
      {item.status === "conflict" && item.kind === "scores" && <ScoresConflict item={item} />}
      {item.status === "conflict" && !online && item.kind === "register" && (
        <p className="font-sans text-body-sm text-muted">
          Connect to the internet to see what changed.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {item.status === "refused" && (
          <Button
            variant="outline"
            disabled={!online}
            onClick={() =>
              void put({ ...item, status: "waiting", problem: undefined }).then(() => flush(client))
            }
          >
            Try again
          </Button>
        )}
        <Discard item={item} />
      </div>
    </li>
  );
}

/** Changes on this phone: registers and scores saved offline, and any that need a choice. */
export function ChangesPage() {
  const online = useOnline();
  const client = useQueryClient();
  const { items, loaded } = useOutbox();
  const waiting = items.filter((item) => item.status === "waiting").length;
  const [sending, setSending] = useState(false);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="My account"
        title="Changes on this phone"
        description="Registers and scores saved without a connection. They go to the school by themselves when you’re online."
        actions={
          waiting > 0 ? (
            <Button
              disabled={!online}
              loading={sending}
              loadingText="Sending…"
              onClick={() => {
                setSending(true);
                void flush(client).finally(() => setSending(false));
              }}
            >
              <CloudUpload aria-hidden="true" /> Send now
            </Button>
          ) : undefined
        }
        className="mb-0"
      />
      {!online && (
        <Alert tone="info" title="You’re offline">
          {waiting > 0
            ? `${changesText(waiting)} will be sent when you’re back online.`
            : "Anything you save now stays on this phone until you’re back online."}
        </Alert>
      )}
      {!loaded ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface-raised p-8 text-center font-sans text-body text-muted">
          Nothing waiting. Everything you saved is at the school.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <ItemCard key={item.key} item={item} online={online} />
          ))}
        </ul>
      )}
      <p className="font-sans text-caption text-muted">
        Signing out deletes anything still waiting here. So does not opening the app on this phone
        for 7 days.
      </p>
    </div>
  );
}
