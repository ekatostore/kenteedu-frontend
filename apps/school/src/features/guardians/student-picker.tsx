"use client";

import { Avatar } from "@repo/ui/avatar";
import { Input } from "@repo/ui/input";
import { CircleAlert, Search, X } from "lucide-react";
import { useState } from "react";

import { useStudentSearch } from "./api";

export interface PickedStudent {
  id: string;
  name: string;
  detail: string;
}

/** Search students by name or admission number and collect the ones picked. */
export function StudentPicker({
  idPrefix,
  label,
  picked,
  exclude = [],
  single = false,
  error,
  onChange,
}: {
  idPrefix: string;
  label: string;
  picked: PickedStudent[];
  exclude?: string[];
  single?: boolean;
  error?: string;
  onChange: (picked: PickedStudent[]) => void;
}) {
  const [q, setQ] = useState("");
  const search = useStudentSearch(q);
  const taken = new Set([...picked.map((student) => student.id), ...exclude]);
  const options =
    q.trim().length >= 2 ? (search.data?.results ?? []).filter((row) => !taken.has(row.id)) : [];
  const showSearch = !single || picked.length === 0;
  const errorId = `${idPrefix}-error`;

  return (
    <div className="flex flex-col gap-3">
      {picked.length > 0 && (
        <ul
          aria-label={single ? "Student chosen" : "Students chosen"}
          className="flex flex-wrap gap-2"
        >
          {picked.map((student) => (
            <li
              key={student.id}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 ps-1 pe-1"
            >
              <Avatar name={student.name} colorKey={student.id} size="sm" />
              <span className="font-sans text-body-sm text-ink">
                <span className="font-semibold">{student.name}</span>
                {student.detail && <span className="text-muted">{` · ${student.detail}`}</span>}
              </span>
              <button
                type="button"
                className="hover-tint inline-flex size-9 items-center justify-center rounded-full text-muted"
                onClick={() => onChange(picked.filter((item) => item.id !== student.id))}
              >
                <X aria-hidden="true" className="size-4" />
                <span className="sr-only">{`Remove ${student.name}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {showSearch && (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${idPrefix}-search`} className="text-label text-ink-soft">
            {label}
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              id={`${idPrefix}-search`}
              type="search"
              className="ps-11"
              placeholder="Type a name or admission number"
              autoComplete="off"
              value={q}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          {error && (
            <p
              id={errorId}
              className="flex items-start gap-1.5 text-caption font-semibold text-danger"
            >
              <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          {q.trim().length >= 2 && (
            <div role="status" className="font-sans text-caption text-muted">
              {search.isFetching && options.length === 0
                ? "Searching…"
                : search.isError
                  ? "We couldn’t search the students just now."
                  : options.length === 0
                    ? "No active student matches."
                    : null}
            </div>
          )}
          {options.length > 0 && (
            <ul
              aria-label="Matching students"
              className="flex flex-col divide-y divide-line rounded-xl border border-line"
            >
              {options.map((row) => {
                const detail = [row.admission_number, row.school_class?.name]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      className="hover-tint flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left font-sans text-body-sm"
                      onClick={() => {
                        onChange([...picked, { id: row.id, name: row.full_name, detail }]);
                        setQ("");
                      }}
                    >
                      <Avatar name={row.full_name} colorKey={row.id} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">{row.full_name}</span>
                        {detail && <span className="block text-caption text-muted">{detail}</span>}
                      </span>
                      <span className="text-caption font-semibold text-success">Add</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
