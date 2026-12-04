"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Download } from "lucide-react";
import { useState } from "react";

import { buildUrl, FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";

import {
  REPORT_REASONS,
  useConversations,
  useForward,
  useReportMessage,
  type Message,
} from "./api";
import { quoteText } from "./messages";

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

/** A photo full screen, with a download button. */
export function ImageViewer({
  conversation,
  message,
  onClose,
}: {
  conversation: string;
  message: Message | null;
  onClose: () => void;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const file = message?.attachment;
  return (
    <Dialog open={!!message} onOpenChange={(open) => !open && onClose()}>
      {message && file && (
        <DialogContent
          size="lg"
          title={message.sender?.full_name ?? "Photo"}
          description={message.body || file.filename}
        >
          <DialogBody className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- served by the API */}
            <img
              src={String(
                buildUrl(`v1/messages/${conversation}/messages/${message.id}/attachment/`),
              )}
              alt={message.body ? `Photo: ${message.body}` : "Photo"}
              className="max-h-[70dvh] w-auto max-w-full rounded-xl object-contain"
            />
            {problem && (
              <Alert tone="danger" role="alert">
                {problem}
              </Alert>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setProblem(null);
                downloadFile(
                  `v1/messages/${conversation}/messages/${message.id}/attachment/`,
                  undefined,
                  file.filename,
                ).catch((failure: unknown) => setProblem(problemOf(failure)));
              }}
            >
              <Download aria-hidden="true" /> Download
            </Button>
            <DialogClose asChild>
              <Button>Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** Forward a message to up to five of your conversations. */
export function ForwardDialog({
  conversation,
  message,
  onClose,
}: {
  conversation: string;
  message: Message | null;
  onClose: () => void;
}) {
  const list = useConversations({});
  const forward = useForward(conversation);
  const [chosen, setChosen] = useState<string[]>([]);
  const [sent, setSent] = useState<number | null>(null);
  const close = () => {
    forward.reset();
    setChosen([]);
    setSent(null);
    onClose();
  };
  return (
    <Dialog open={!!message} onOpenChange={(open) => !open && close()}>
      {message && (
        <DialogContent
          title="Forward message"
          description={quoteText(message.body, message.attachment?.content_type ?? "", false)}
        >
          <DialogBody className="flex flex-col gap-3">
            {forward.error && (
              <Alert tone="danger" role="alert">
                {problemOf(forward.error)}
              </Alert>
            )}
            {sent !== null ? (
              <Alert tone="success" role="status">
                {sent === 1 ? "Forwarded." : `Forwarded to ${sent} conversations.`}
              </Alert>
            ) : (
              <fieldset className="flex flex-col gap-1">
                <legend className="mb-2 font-sans text-body-sm text-muted">
                  Choose up to five conversations.
                </legend>
                {(list.data?.results ?? []).map((item) => {
                  const on = chosen.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="hover-tint flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 font-sans"
                    >
                      <input
                        type="checkbox"
                        className="size-5 accent-success"
                        checked={on}
                        disabled={!on && chosen.length >= 5}
                        onChange={() =>
                          setChosen(
                            on ? chosen.filter((id) => id !== item.id) : [...chosen, item.id],
                          )
                        }
                      />
                      <Avatar name={item.title} size="sm" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-body font-bold text-ink">{item.title}</span>
                        <span className="truncate text-caption text-muted">{item.subtitle}</span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            )}
          </DialogBody>
          <DialogFooter>
            {sent !== null ? (
              <Button onClick={close}>Done</Button>
            ) : (
              <>
                <DialogClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DialogClose>
                <Button
                  disabled={chosen.length === 0}
                  loading={forward.isPending}
                  loadingText="Forwarding…"
                  onClick={() =>
                    forward.mutate(
                      { message: message.id, to: chosen },
                      { onSuccess: (answer) => setSent(answer.sent) },
                    )
                  }
                >
                  Forward
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** Report a message to the school office (safeguarding). */
export function ReportDialog({
  conversation,
  message,
  onClose,
}: {
  conversation: string;
  message: Message | null;
  onClose: () => void;
}) {
  const report = useReportMessage(conversation);
  const [reason, setReason] = useState<string>("");
  const [note, setNote] = useState("");
  const close = () => {
    report.reset();
    setReason("");
    setNote("");
    onClose();
  };
  return (
    <Dialog open={!!message} onOpenChange={(open) => !open && close()}>
      {message && (
        <DialogContent
          title="Report to the school"
          description="The school office will see this message, who sent it and the messages around it."
        >
          <DialogBody className="flex flex-col gap-4">
            <blockquote className="rounded-lg border-s-4 border-line bg-surface-sunken px-4 py-3 font-sans text-body-sm text-ink">
              <span className="block font-bold">{message.sender?.full_name}</span>
              {quoteText(message.body, message.attachment?.content_type ?? "", false)}
            </blockquote>
            {report.isSuccess ? (
              <Alert tone="success" role="status" title="Reported">
                Thank you. The school office has been told and will look into it.
              </Alert>
            ) : (
              <>
                {report.error && (
                  <Alert tone="danger" role="alert">
                    {problemOf(report.error)}
                  </Alert>
                )}
                <fieldset className="flex flex-col gap-2 font-sans">
                  <legend className="mb-1 text-body-sm font-bold text-ink">What’s wrong?</legend>
                  {REPORT_REASONS.map((item) => (
                    <label key={item.value} className="flex min-h-10 items-center gap-3 text-body">
                      <input
                        type="radio"
                        name="report-reason"
                        className="size-5 accent-success"
                        value={item.value}
                        checked={reason === item.value}
                        onChange={() => setReason(item.value)}
                      />
                      {item.label}
                    </label>
                  ))}
                </fieldset>
                <label className="flex flex-col gap-1.5 font-sans text-body-sm font-bold text-ink">
                  Anything else the school should know? (optional)
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    className="rounded-lg border border-field bg-surface-raised px-4 py-2.5 text-body font-normal text-ink focus-visible:outline-3 focus-visible:outline-success"
                  />
                </label>
              </>
            )}
          </DialogBody>
          <DialogFooter>
            {report.isSuccess ? (
              <Button onClick={close}>Done</Button>
            ) : (
              <>
                <DialogClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DialogClose>
                <Button
                  disabled={!reason}
                  loading={report.isPending}
                  loadingText="Reporting…"
                  onClick={() => report.mutate({ message: message.id, reason, note })}
                >
                  Report
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
