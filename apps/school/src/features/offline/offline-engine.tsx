"use client";

import { useEffect } from "react";

import { todayIso } from "@/features/attendance/attendance";
import { fetchAttendanceClasses, fetchSheet } from "@/features/attendance/api";
import { useSession } from "@/features/auth/session";
import { fetchGradebook, fetchGradebookChoices } from "@/features/exams/api";
import { reattach } from "@/features/notifications/push";

import { tidy } from "./store";
import { useSync } from "./sync";

const PREP_KEY = "kenteedu.offline.prepared";
const MAX_REGISTERS = 6;
const MAX_GRADEBOOKS = 8;

export const OFFLINE_PAGES = ["/attendance", "/exams/gradebook", "/changes", "/dashboard"];

function preparedToday(owner: string, day: string): boolean {
  try {
    return localStorage.getItem(PREP_KEY) === `${owner}:${day}`;
  } catch {
    return true;
  }
}

function markPrepared(owner: string, day: string) {
  try {
    localStorage.setItem(PREP_KEY, `${owner}:${day}`);
  } catch {}
}

async function prepare(canRegister: boolean, canScore: boolean) {
  if (canRegister) {
    const classes = await fetchAttendanceClasses();
    const session = classes.sessions[0]?.key ?? "morning";
    const mine = classes.results.filter((item) => item.is_class_teacher);
    const chosen = (mine.length > 0 ? mine : classes.results).slice(0, MAX_REGISTERS);
    for (const item of chosen) await fetchSheet(item.id, todayIso(), session).catch(() => null);
  }
  if (canScore) {
    const choices = await fetchGradebookChoices();
    const mine = choices.results.filter((item) => item.mine).slice(0, MAX_GRADEBOOKS);
    for (const item of mine) {
      await fetchGradebook(item.school_class.id, item.subject.id).catch(() => null);
    }
  }
}

export function OfflineEngine() {
  const { account, can } = useSession();
  useSync();

  const staff = account.role.kind === "staff" && !account.support;
  const canRegister = staff && can("attendance", "create");
  const canScore = staff && can("exams", "edit");

  useEffect(() => {
    void tidy();
    if (!navigator.onLine) return;
    void reattach(account.id).catch(() => undefined);
    const day = todayIso();
    if (!(canRegister || canScore) || preparedToday(account.id, day)) return;
    const timer = window.setTimeout(() => {
      void prepare(canRegister, canScore)
        .then(() => markPrepared(account.id, day))
        .catch(() => undefined);
      navigator.serviceWorker?.controller?.postMessage({ type: "keep", pages: OFFLINE_PAGES });
    }, 3_000);
    return () => window.clearTimeout(timer);
  }, [account.id, canRegister, canScore]);

  return null;
}
