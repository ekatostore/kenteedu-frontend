"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { isProduction } from "@/config/env";
import { normalizeSchoolAddress } from "@/lib/tenant";

import { getSchool, type School, type SignInResult } from "./api";
import { AuthHeading } from "./components/auth-heading";
import { CodeSignIn } from "./components/code-sign-in";
import { ForgotPasswordForm } from "./components/forgot-password";
import { PasswordSignInForm } from "./components/password-sign-in";
import { SchoolFinder } from "./components/school-finder";
import { forgetSchool, rememberSchool, useRememberedSchool } from "./remembered-school";

type Method = "password" | "code" | "forgot";

type Notice = { kind: "not-found"; address: string } | { kind: "unavailable" };

type View =
  | { kind: "find"; notice?: Notice }
  | { kind: "school"; school: School; method: Method; identifier: string }
  | { kind: "signed-in"; school: School; redirectTo: string };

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
 *   2. sign in to it — password, a one-time SMS code, or a password reset.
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

  const openSchool = (school: School, method: Method = "password", identifier = "") =>
    go({ kind: "school", school, method, identifier });

  const signedIn = (school: School) => (result: SignInResult) => {
    rememberSchool(school);
    go({ kind: "signed-in", school, redirectTo: result.redirectTo });
    // TODO(backend): window.location.assign(result.redirectTo) once the school app and its
    // session cookies are live. Until then this screen stands in for the redirect.
  };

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
      ? { kind: "school", school: lookup.school, method: "password", identifier: "" }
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

    case "school": {
      const { school, method, identifier } = current;
      const changeSchool = () => go({ kind: "find" });

      if (method === "code") {
        return (
          <CodeSignIn
            key={screen}
            autoFocusHeading={autoFocusHeading}
            school={school}
            defaultIdentifier={identifier}
            onChangeSchool={changeSchool}
            onUsePassword={() => openSchool(school, "password", identifier)}
            onSignedIn={signedIn(school)}
          />
        );
      }
      if (method === "forgot") {
        return (
          <ForgotPasswordForm
            key={screen}
            autoFocusHeading={autoFocusHeading}
            school={school}
            defaultIdentifier={identifier}
            onBack={() => openSchool(school, "password", identifier)}
          />
        );
      }
      return (
        <PasswordSignInForm
          key={screen}
          autoFocusHeading={autoFocusHeading}
          school={school}
          defaultIdentifier={identifier}
          onChangeSchool={changeSchool}
          onUseCode={(typed) => openSchool(school, "code", typed)}
          onForgotPassword={(typed) => openSchool(school, "forgot", typed)}
          onSignedIn={signedIn(school)}
        />
      );
    }

    case "signed-in": {
      const { school, redirectTo } = current;
      return (
        <div key={screen} className="flex flex-col gap-7">
          <span
            aria-hidden="true"
            className="inline-flex size-14 items-center justify-center rounded-full bg-success-soft text-success-ink"
          >
            <CircleCheck className="size-7" />
          </span>
          <AuthHeading
            focusOnMount
            title="You’re signed in"
            lead={<p>Taking you to {school.name}…</p>}
          />
          {!isProduction && (
            <Alert tone="info" title="Preview only">
              The school app isn’t connected yet. When it is, you’ll go straight to{" "}
              <span className="font-semibold break-all">{redirectTo}</span>.
            </Alert>
          )}
          <Button variant="outline" size="lg" className="w-full" onClick={() => openSchool(school)}>
            Back to sign in
          </Button>
        </div>
      );
    }
  }
}
