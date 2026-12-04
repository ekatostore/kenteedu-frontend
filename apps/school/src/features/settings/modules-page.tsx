"use client";

import { Alert } from "@repo/ui/alert";
import { cn } from "@repo/ui/cn";
import { Switch } from "@repo/ui/switch";
import { Lock, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import type { ModuleState } from "@/features/setup/api";
import { FALLBACK_ERROR } from "@/lib/api";

import { useModules, useSaveModules } from "./api";
import { SettingsFrame, TabError, TabLoading } from "./settings-shell";

/** "Lb" for Library, "Fe" for Fees… the tile at the start of each row. */
function tile(label: string): string {
  const letters = label.replace(/[^A-Za-z]/g, "");
  return `${letters.slice(0, 1).toUpperCase()}${letters.slice(1, 2).toLowerCase()}`;
}

function ModulesList({ data }: { data: ModuleState }) {
  const { can } = useSession();
  const editable = can("settings", "edit");
  const save = useSaveModules();
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // While a change saves, the screen shows it already.
  const pending = save.isPending ? new Set(save.variables) : null;
  const isOn = (id: string, saved: boolean) => (pending ? pending.has(id) : saved);
  const count = data.optional.filter((item) => isOn(item.id, item.enabled)).length;

  function flip(id: string, label: string, on: boolean) {
    const enabled = data.optional
      .filter((item) => (item.id === id ? on : item.enabled))
      .map((item) => item.id);
    setMessage(null);
    setProblem(null);
    save.mutate(enabled, {
      onSuccess: () => setMessage(`${label} is ${on ? "on" : "off"}.`),
      onError: (failure) => setProblem(failure.message || FALLBACK_ERROR),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Alert tone="info">
        Turning a module <strong>off</strong> hides its menu items, pages and dashboard widgets for
        everyone and pauses its background jobs (such as fee reminders).{" "}
        <strong>Your data is kept</strong> and comes back when you turn it on again.
      </Alert>
      {!editable && (
        <Alert tone="info">Your role can look at the modules but not turn them on or off.</Alert>
      )}
      {problem && (
        <Alert tone="danger" role="alert" title="That change didn’t save">
          {problem}
        </Alert>
      )}
      <p role="status" className={message ? "font-sans text-body-sm text-success" : "sr-only"}>
        {message}
      </p>

      <section
        aria-labelledby="optional-heading"
        className="rounded-2xl border border-line bg-surface-raised p-6 sm:p-8"
      >
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="optional-heading" className="text-display-md text-ink">
            Optional modules
          </h2>
          <p className="font-sans text-body-sm font-bold text-ink">
            {`${count} of ${data.optional.length} on`}
          </p>
        </div>
        <ul className="divide-y divide-line">
          {data.optional.map((item) => {
            const on = isOn(item.id, item.enabled);
            return (
              <li
                key={item.id}
                className="grid gap-3 py-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-center md:gap-6"
              >
                <div className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-14 shrink-0 items-center justify-center rounded-xl font-sans text-body-sm font-bold",
                      on ? "bg-brand text-accent" : "bg-surface-sunken text-ink-soft",
                    )}
                  >
                    {tile(item.label)}
                  </span>
                  <div className="min-w-0 font-sans">
                    <p className="flex flex-wrap items-center gap-2 text-body font-bold text-ink">
                      {item.label}
                      {item.badge && (
                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-micro font-bold text-accent-ink">
                          {item.badge}
                        </span>
                      )}
                    </p>
                    <p className="text-body-sm text-ink-soft">{item.description}</p>
                  </div>
                </div>
                <p className="ps-[4.5rem] font-sans text-body-sm text-ink-soft md:ps-0">
                  {item.adds}
                </p>
                <div className="flex items-center gap-3 ps-[4.5rem] md:ps-0">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-7 font-sans text-body-sm font-bold",
                      on ? "text-success" : "text-muted",
                    )}
                  >
                    {on ? "On" : "Off"}
                  </span>
                  <Switch
                    checked={on}
                    label={item.label}
                    disabled={!editable || save.isPending}
                    onCheckedChange={(next) => flip(item.id, item.label, next)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-labelledby="core-heading"
        className="rounded-2xl border border-line bg-surface-raised p-6 sm:p-8"
      >
        <h2 id="core-heading" className="text-display-md text-ink">
          Core modules
        </h2>
        <p className="mt-1 font-sans text-body-sm text-muted">
          Always on — the system needs these to work.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {data.core.map((name) => (
            <li
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 font-sans text-label text-ink-soft"
            >
              <Lock aria-hidden="true" className="size-3.5" />
              {name}
            </li>
          ))}
        </ul>
      </section>

      <p className="flex items-start gap-2 font-sans text-caption text-muted">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Some optional modules don’t have their own pages in the app yet. Turning them on now keeps
        their roles and permissions ready.
      </p>
    </div>
  );
}

function ModulesTab() {
  const modules = useModules();
  if (modules.isPending) return <TabLoading />;
  if (modules.isError) {
    return <TabError message={modules.error.message} onRetry={() => void modules.refetch()} />;
  }
  return <ModulesList data={modules.data} />;
}

/** Settings → Modules (09/01): turn the optional modules on or off. */
export function ModulesPage() {
  return (
    <SettingsFrame tab="modules">
      <ModulesTab />
    </SettingsFrame>
  );
}
