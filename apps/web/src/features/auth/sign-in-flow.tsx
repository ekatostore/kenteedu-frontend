"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { Alert } from "@repo/ui/alert";
import { Spinner } from "@repo/ui/spinner";
import { normalizeSchoolAddress } from "@/lib/tenant";

import { getSchool, type School } from "./api";
import { SchoolFinder } from "./components/school-finder";
import { SchoolHandover } from "./components/school-handover";
import { forgetSchool, useRememberedSchool } from "./remembered-school";

type Notice = { kind: "not-found"; address: string } | { kind: "unavailable" };

type View = { kind: "find"; notice?: Notice } | { kind: "school"; school: School };
interface ParamLookup {
  slug: string;
  school: School | null;
  failed: boolean;
}

// ?school= is read once on the client (no subscription): after that, the flow owns the URL.
// Reading it this way keeps the page static — useSearchParams would opt it out.
const noSubscription = () => () => {};
const readSchoolParam = () => new URLSearchParams(window.location.search).get("school");

/** Keep ?school=<slug> in the address bar so the page can be bookmarked or shared. */
function syncSchoolParam(slug: string | null) {
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set("school", slug);
  else url.searchParams.delete("school");
  window.history.replaceState(null, "", url);
}

function NoticeAlert({ notice }: { notice: Notice }) {
  if (notice.kind === "unavailable") {
    return (
      <Alert tone="danger" title="We couldn’t load your school">
        We can’t reach the sign-in service right now. Check your connection, then search below.
      </Alert>
    );
  }
  return (
    <Alert tone="warning" title="We couldn’t find that school">
      Nothing matches “<span className="break-all">{notice.address}</span>”. Check the address your
      school gave you, or search by name below.
    </Alert>
  );
}

/**
 * School sign in, in two steps:
 *   1. find your school (by address or name, or continue with the one used last time);
 *   2. go to its own sign-in page (<school>.<root>/sign-in) in the school app, where
 *      passwords, SMS codes, two-step and resets are handled.
 * A ?school=<slug> link skips step 1.
 */
export function SignInFlow() {
  const rawParam = useSyncExternalStore(noSubscription, readSchoolParam, () => null);
  const paramSlug = rawParam ? normalizeSchoolAddress(rawParam) : null;
  const remembered = useRememberedSchool();

  const [view, setView] = useState<View | null>(null);
  const [lookup, setLookup] = useState<ParamLookup | null>(null);
  // Changes on every move, so each screen mounts fresh and focuses its heading.
  const [screen, setScreen] = useState(0);

  // Deep link: look up the school named in ?school=.
  useEffect(() => {
    if (!paramSlug) return;
    const controller = new AbortController();
    getSchool(paramSlug, { signal: controller.signal }).then(
      (school) => setLookup({ slug: paramSlug, school, failed: false }),
      () => {
        if (!controller.signal.aborted) setLookup({ slug: paramSlug, school: null, failed: true });
      },
    );
    return () => controller.abort();
  }, [paramSlug]);

  function go(next: View) {
    setView(next);
    setScreen((count) => count + 1);
    if (next.kind === "school") syncSchoolParam(next.school.slug);
    if (next.kind === "find") syncSchoolParam(null);
  }

  const openSchool = (school: School) => go({ kind: "school", school });

  // Before the person does anything, the screen follows the URL.
  let current: View | "loading";
  if (view) {
    current = view;
  } else if (rawParam && !paramSlug) {
    current = { kind: "find", notice: { kind: "not-found", address: rawParam } };
  } else if (paramSlug && lookup?.slug !== paramSlug) {
    current = "loading";
  } else if (paramSlug && lookup) {
    current = lookup.school
      ? { kind: "school", school: lookup.school }
      : {
          kind: "find",
          notice: lookup.failed
            ? { kind: "unavailable" }
            : { kind: "not-found", address: rawParam ?? paramSlug },
        };
  } else {
    current = { kind: "find" };
  }

  const autoFocusHeading = screen > 0;

  if (current === "loading") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-16 text-body text-muted">
        <Spinner className="size-7 text-success" />
        <p>Finding your school…</p>
      </div>
    );
  }

  switch (current.kind) {
    case "find":
      return (
        <SchoolFinder
          key={screen}
          autoFocusHeading={autoFocusHeading}
          remembered={remembered}
          onSelect={(school) => openSchool(school)}
          onForget={() => {
            forgetSchool();
            go({ kind: "find" });
          }}
          notice={current.notice && <NoticeAlert notice={current.notice} />}
        />
      );

    case "school":
      return (
        <SchoolHandover
          key={screen}
          autoFocusHeading={autoFocusHeading}
          school={current.school}
          onChangeSchool={() => go({ kind: "find" })}
        />
      );
  }
}
