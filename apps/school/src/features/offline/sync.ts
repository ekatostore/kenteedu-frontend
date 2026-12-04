"use client";

import { ApiError } from "@repo/api";
import { isSessionEnded } from "@repo/api/query";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { attendanceKeys, sheetSchema } from "@/features/attendance/api";
import { examKeys, gradebookSchema } from "@/features/exams/api";
import { addToThread, sendMessage } from "@/features/messages/api";
import { api } from "@/lib/api";

import { isOfflineError } from "./network";
import {
  afterScores,
  overlayBook,
  registerKey,
  registerRequest,
  scoresRequest,
  type MessageItem,
  type OutboxItem,
  type RegisterItem,
  type ScoresItem,
} from "./outbox";
import { drop, items, put, remember, subscribe } from "./store";

const RETRY_MS = 60_000;
let running: Promise<void> | null = null;

async function sendRegister(client: QueryClient, item: RegisterItem) {
  const { school_class, date, session } = item.body;
  const sheet = await api.put("v1/attendance/register/", registerRequest(item), {
    schema: sheetSchema,
  });
  await remember(registerKey(school_class, date, session), sheet);
  await drop(item.key);
  client.setQueryData(attendanceKeys.sheet(school_class, date, session), sheet);
  for (const part of ["history", "report", "class"]) {
    void client.invalidateQueries({ queryKey: ["school", "attendance", part] });
  }
}

async function sendScores(client: QueryClient, item: ScoresItem) {
  const { school_class, subject, term = "" } = item.sheet;
  const book = await api.put("v1/exams/gradebook/", scoresRequest(item), {
    schema: gradebookSchema,
  });
  const left = afterScores(item, book.conflicts ?? []);
  await remember(item.key, { ...book, conflicts: undefined });
  if (left) await put(left);
  else await drop(item.key);
  client.setQueryData(
    examKeys.gradebook(school_class, subject, term),
    overlayBook(book, left ?? undefined),
  );
  void client.invalidateQueries({ queryKey: ["school", "exams", "approval"] });
}

async function sendChat(client: QueryClient, item: MessageItem) {
  const message = await sendMessage(item.conversation, { ...item.body, attachment: null });
  await drop(item.key);
  addToThread(client, item.conversation, message);
  void client.invalidateQueries({ queryKey: ["school", "messages", "list"] });
}

/** Why the API turned it down, kept on the row for the person to read. */
async function refuse(item: OutboxItem, error: ApiError) {
  const conflict = error.code === "register_changed";
  await put({ ...item, status: conflict ? "conflict" : "refused", problem: error.message });
}

async function run(client: QueryClient): Promise<void> {
  for (const item of await items()) {
    if (item.status !== "waiting") continue;
    try {
      if (item.kind === "register") await sendRegister(client, item);
      else if (item.kind === "message") await sendChat(client, item);
      else await sendScores(client, item);
    } catch (error) {
      // Still offline, or signed out: stop and try again later (nothing is lost).
      if (isOfflineError(error) || isSessionEnded(error)) return;
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        await refuse(item, error);
        continue;
      }
      return; // the API is having trouble: later
    }
  }
}

/** Send everything waiting, one at a time and in the order it was saved. */
export function flush(client: QueryClient): Promise<void> {
  running ??= run(client).finally(() => {
    running = null;
  });
  return running;
}

/** In the app shell: send what's waiting on start, when the connection comes back, when the
 * app comes to the front, and every minute while something is waiting. */
export function useSync() {
  const client = useQueryClient();

  useEffect(() => {
    const go = () => {
      if (navigator.onLine) void flush(client);
    };
    const visible = () => {
      if (document.visibilityState === "visible") go();
    };
    go();
    window.addEventListener("online", go);
    document.addEventListener("visibilitychange", visible);
    const timer = window.setInterval(() => {
      void items().then((found) => {
        if (found.some((item) => item.status === "waiting")) go();
      });
    }, RETRY_MS);
    // Something saved while online (a flaky connection): try straight away.
    const stop = subscribe(() => {
      window.setTimeout(go, 2_000);
    });
    return () => {
      window.removeEventListener("online", go);
      document.removeEventListener("visibilitychange", visible);
      window.clearInterval(timer);
      stop();
    };
  }, [client]);
}
