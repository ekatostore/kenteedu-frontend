"use client";

import { Avatar } from "@repo/ui/avatar";
import { Input } from "@repo/ui/input";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

import { useContacts } from "./api";

function useSettled(value: string, delay = 300): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/**
 * Chosen people as chips, and a search of the people this person may message (the API's
 * rule: parents reach their children's teachers and the office, never other parents).
 */
export function PeoplePicker({
  id,
  chosen,
  single = false,
  exclude = [],
  onChange,
}: {
  id: string;
  chosen: Record<string, string>;
  single?: boolean;
  exclude?: string[];
  onChange: (next: Record<string, string>) => void;
}) {
  const [typed, setTyped] = useState("");
  const q = useSettled(typed.trim());
  const contacts = useContacts(q, "", true);
  const results = (contacts.data?.results ?? []).filter(
    (person) => !chosen[person.id] && !exclude.includes(person.id),
  );
  const full = single && Object.keys(chosen).length > 0;

  return (
    <div className="flex flex-col gap-2">
      {Object.keys(chosen).length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Chosen">
          {Object.entries(chosen).map(([personId, name]) => (
            <li
              key={personId}
              className="inline-flex items-center gap-2 rounded-full bg-surface-sunken py-1 ps-1 pe-1 font-sans text-body-sm font-bold text-ink"
            >
              <Avatar name={name} size="sm" />
              {name}
              <button
                type="button"
                className="hover-tint inline-flex size-7 items-center justify-center rounded-full"
                onClick={() => {
                  const next = { ...chosen };
                  delete next[personId];
                  onChange(next);
                }}
              >
                <X aria-hidden="true" className="size-4" />
                <span className="sr-only">{`Remove ${name}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <>
          <Input
            id={id}
            type="search"
            autoComplete="off"
            placeholder="Search staff or parents"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
          <div className="max-h-56 overflow-y-auto rounded-lg border border-line">
            {contacts.isPending ? (
              <p className="p-3 font-sans text-body-sm text-muted">Loading…</p>
            ) : contacts.isError ? (
              <p className="p-3 font-sans text-body-sm text-danger-ink">{contacts.error.message}</p>
            ) : results.length === 0 ? (
              <p className="p-3 font-sans text-body-sm text-muted">
                {q ? "Nobody matches." : "Nobody to add."}
              </p>
            ) : (
              <ul>
                {results.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      className="hover-tint flex w-full items-center gap-3 px-3 py-2 text-left font-sans"
                      onClick={() => {
                        onChange(
                          single
                            ? { [person.id]: person.full_name }
                            : { ...chosen, [person.id]: person.full_name },
                        );
                        setTyped("");
                      }}
                    >
                      <Avatar name={person.full_name} size="sm" />
                      <span className="flex min-w-0 flex-col">
                        <span className="text-body-sm font-bold text-ink">{person.full_name}</span>
                        {person.description && (
                          <span className="truncate text-caption text-muted">
                            {person.description}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {contacts.data && contacts.data.results.length >= 30 && (
            <p className="font-sans text-caption text-muted">
              Showing the first 30. Type a name to find others.
            </p>
          )}
        </>
      )}
    </div>
  );
}
