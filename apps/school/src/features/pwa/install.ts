"use client";

import { useState, useSyncExternalStore } from "react";

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as InstallPrompt;
    tell();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    tell();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

export function isIos(userAgent: string, touchPoints = 0): boolean {
  return /iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && touchPoints > 1);
}

const noSubscription = () => () => undefined;
const onIos = () => isIos(navigator.userAgent, navigator.maxTouchPoints);

export function useIos(): boolean {
  return useSyncExternalStore(noSubscription, onIos, () => false);
}

export function useStandalone(): boolean {
  return useSyncExternalStore(noSubscription, isStandalone, () => true);
}

export function useInstall() {
  const prompt = useSyncExternalStore(
    subscribe,
    () => deferred,
    () => null,
  );
  const ios = useIos();
  const standalone = useStandalone();
  const [helpOpen, setHelpOpen] = useState(false);

  return {
    canInstall: !standalone && (prompt !== null || ios),
    ios,
    helpOpen,
    setHelpOpen,
    async prompt() {
      if (prompt) {
        await prompt.prompt();
        await prompt.userChoice.catch(() => undefined);
        deferred = null;
        tell();
      } else if (ios) {
        setHelpOpen(true);
      }
    },
  };
}
