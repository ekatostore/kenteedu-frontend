"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { BellRing } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { useSession } from "@/features/auth/session";
import { useIos, useStandalone } from "@/features/pwa/install";
import { FALLBACK_ERROR } from "@/lib/api";

import { pushSupported, usePushChange, usePushStatus, useSendTestPush } from "./push";

const noSubscription = () => () => undefined;

const box = "mt-4 flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 font-sans";

/** Phone notifications on this device (P1), above the settings table. */
export function PushCard() {
  const { account } = useSession();
  const status = usePushStatus();
  const change = usePushChange();
  const test = useSendTestPush();
  const supported = useSyncExternalStore(noSubscription, pushSupported, () => false);
  const ios = useIos();
  const standalone = useStandalone();
  const iosTab = ios && !standalone;
  const [tested, setTested] = useState(false);

  if (status.isPending) return null;
  if (status.isError || !status.data.available) return null; // not set up for this school yet

  const heading = (
    <p className="flex items-center gap-2 text-body-sm font-bold text-ink">
      <BellRing aria-hidden="true" className="size-4" /> Phone notifications
    </p>
  );

  if (iosTab || !supported) {
    return (
      <div className={box}>
        {heading}
        <p className="text-body-sm text-ink-soft">
          {iosTab
            ? "On iPhone and iPad, add the app to your Home Screen first (Share → Add to Home Screen), open it from there, and turn them on here."
            : "This browser can’t show phone notifications. Chrome, Edge, Firefox and Samsung Internet can."}
        </p>
      </div>
    );
  }

  const on = status.data.this_device;
  const blocked = typeof Notification !== "undefined" && Notification.permission === "denied";

  return (
    <div className={box}>
      {heading}
      <p className="text-body-sm text-ink-soft">
        {on
          ? "On for this device. Tick “Phone” below for what you want to hear about."
          : "Get the notifications you choose under “Phone” on this device, even when the app is closed."}
      </p>
      {blocked && !on && (
        <Alert tone="warning">
          Notifications are blocked for this site. Allow them in the browser’s site settings, then
          turn them on here.
        </Alert>
      )}
      {change.isError && (
        <Alert tone="danger" role="alert">
          {change.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      {test.isError && (
        <Alert tone="danger" role="alert">
          {test.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {on ? (
          <>
            <Button
              size="sm"
              variant="outline"
              loading={test.isPending}
              loadingText="Sending…"
              onClick={() => test.mutate(undefined, { onSuccess: () => setTested(true) })}
            >
              Send a test
            </Button>
            <Button
              size="sm"
              variant="ghost"
              loading={change.isPending}
              loadingText="Turning off…"
              onClick={() => change.mutate({ on: false })}
            >
              Turn off on this device
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            loading={change.isPending}
            loadingText="Turning on…"
            disabled={blocked}
            onClick={() =>
              change.mutate({ on: true, publicKey: status.data.public_key, owner: account.id })
            }
          >
            Turn on for this device
          </Button>
        )}
        <span role="status" className="text-body-sm text-success">
          {tested && on ? "Test sent. It should arrive in a few seconds." : ""}
        </span>
      </div>
    </div>
  );
}
