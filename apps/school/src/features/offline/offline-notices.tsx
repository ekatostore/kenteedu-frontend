"use client";

import { Alert } from "@repo/ui/alert";
import Link from "next/link";

import { useOnline } from "./network";
import { changesText, counts, type ItemStatus } from "./outbox";
import { useOutbox } from "./use-outbox";

/** On a register or gradebook with something waiting on this phone. */
export function PendingNotice({
  status,
  problem,
  scores = false,
}: {
  status: ItemStatus;
  problem?: string;
  scores?: boolean;
}) {
  if (status === "waiting") {
    return (
      <Alert tone="info" title="Saved on this phone">
        {scores
          ? "These scores go to the school as soon as you’re back online. Totals and grades update then."
          : "This register goes to the school as soon as you’re back online."}
      </Alert>
    );
  }
  return (
    <Alert tone="warning" title={status === "conflict" ? "Choose what to keep" : "Not sent"}>
      {problem ??
        (scores
          ? "Someone changed some of these scores while you were offline."
          : "Someone changed this register while you were offline.")}{" "}
      <Link href="/changes" className="font-bold underline">
        Open Changes on this phone
      </Link>
    </Alert>
  );
}

/** Across the top of every page: offline, and anything waiting or needing the person. */
export function OfflineNotice() {
  const online = useOnline();
  const { items } = useOutbox();
  const figures = counts(items);
  const needs = figures.conflict + figures.refused;

  if (needs > 0) {
    return (
      <Alert tone="warning" title={`${changesText(needs)} on this phone need you`}>
        Someone changed what you saved offline, or the school couldn’t take it.{" "}
        <Link href="/changes" className="font-bold underline">
          Choose what to keep
        </Link>
      </Alert>
    );
  }
  if (!online) {
    return (
      <Alert tone="info" title="You’re offline">
        {`Registers and gradebook scores you save stay on this phone and go to the school when you’re back online.${
          figures.waiting > 0 ? ` ${changesText(figures.waiting)} waiting.` : ""
        }`}
      </Alert>
    );
  }
  if (figures.waiting > 0) {
    return (
      <Alert tone="info">
        {`Sending ${changesText(figures.waiting)} saved on this phone… `}
        <Link href="/changes" className="font-bold underline">
          See them
        </Link>
      </Alert>
    );
  }
  return null;
}
