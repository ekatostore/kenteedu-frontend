"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowRight, Ellipsis, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useClasses, useLevels, type Level, type SchoolClass } from "./api";
import {
  ClassDialog,
  DeleteDialog,
  LevelDialog,
  type ClassTarget,
  type DeleteTarget,
} from "./class-dialogs";
import {
  classFiltersFrom,
  classSearch,
  fill,
  groupChips,
  levelGroups,
  myRole,
  type ClassFilters,
} from "./classes";

function ClassCard({ item }: { item: SchoolClass }) {
  const bar = fill(item.enrolled, item.capacity);
  const role = myRole(item.mine);
  return (
    <Link
      href={`/classes/${item.id}`}
      className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 hover:border-field"
    >
      <div className="flex items-start gap-3">
        <h3 className="min-w-0 flex-1 font-display text-title text-ink group-hover:underline">
          {item.name}
        </h3>
        {item.room && <span className="font-sans text-caption text-muted">{item.room}</span>}
      </div>
      {item.campus && <p className="-mt-2 font-sans text-caption text-muted">{item.campus.name}</p>}
      {role && (
        <p className="font-sans text-body-sm font-bold text-success-ink">{`You: ${role}`}</p>
      )}
      <p className="font-sans text-body-sm text-ink-soft">
        {item.class_teacher ? (
          <>
            Class teacher:{" "}
            <span className="font-bold text-ink">{item.class_teacher.full_name}</span>
          </>
        ) : (
          <span className="text-muted">No class teacher yet</span>
        )}
      </p>
      <div className="flex items-center gap-3">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken"
          aria-hidden="true"
        >
          <div
            className={cn("h-full rounded-full", bar.full ? "bg-danger" : "bg-success")}
            style={{ width: `${bar.percent}%` }}
          />
        </div>
        <span
          className={cn("font-sans text-body-sm font-bold", bar.full ? "text-danger" : "text-ink")}
        >
          {`${item.enrolled}/${item.capacity}`}
          <span className="sr-only">{bar.full ? " students, full" : " students"}</span>
        </span>
      </div>
    </Link>
  );
}

function LevelMenu({
  level,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  level: Level;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  if (!canEdit && !canDelete) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">{`Actions for ${level.name}`}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {canEdit && (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil aria-hidden="true" /> Edit grade level
          </DropdownMenuItem>
        )}
        {canDelete && (
          <DropdownMenuItem tone="danger" onSelect={onDelete}>
            <Trash2 aria-hidden="true" /> Delete grade level
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ClassesList() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = classFiltersFrom(params);
  const levels = useLevels();
  const classes = useClasses({
    group: filters.group || undefined,
    q: filters.q.trim() || undefined,
  });
  const [classTarget, setClassTarget] = useState<ClassTarget | null>(null);
  const [levelTarget, setLevelTarget] = useState<{ level: Level | null } | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const change = useCallback(
    (next: Partial<ClassFilters>) => {
      router.replace(`${pathname}${classSearch({ ...classFiltersFrom(params), ...next })}`, {
        scroll: false,
      });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback((q: string) => change({ q }), [change]);
  const [q, setQ] = useSearchBox(filters.q, applySearch);

  const canCreate = can("classes", "create");
  const canEdit = can("classes", "edit");
  const canDelete = can("classes", "delete");
  const canPromote = can("students", "edit") && account.role.data_scope === "all";
  // Teachers get "My classes": only the classes they lead or teach in (the API sends no
  // others), with their part in each.
  const teaching = account.role.data_scope === "own_classes";
  const levelList = levels.data?.levels ?? [];
  const list = classes.data?.results ?? [];
  const groups = levelGroups(levelList, list, filters);
  const summary = classes.data?.summary;
  const unfiltered = !filters.group && !filters.q.trim();
  const students = list.reduce((total, item) => total + item.enrolled, 0);

  const open = (setter: () => void) => {
    setMessage(null);
    setter();
  };

  return (
    <>
      <PageHeader
        eyebrow={teaching ? "Teaching / My classes" : "Academics / Classes"}
        title={teaching ? "My classes" : "Classes & sections"}
        description={
          summary
            ? [
                teaching
                  ? null
                  : `${count(summary.grade_levels)} grade ${summary.grade_levels === 1 ? "level" : "levels"}`,
                `${count(summary.classes)} ${summary.classes === 1 ? "class" : "classes"}`,
                unfiltered ? `${count(students)} students` : null,
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        actions={
          <>
            {canPromote && (
              <Button asChild variant="outline">
                <Link href="/students/promote">
                  <ArrowRight aria-hidden="true" /> Promote students
                </Link>
              </Button>
            )}
            {canCreate && (
              <Button onClick={() => open(() => setLevelTarget({ level: null }))}>
                <Plus aria-hidden="true" /> Add grade level
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          {levelList.length > 0 && (
            <FilterChips
              label="Stage"
              chips={groupChips(levelList)}
              value={filters.group}
              onChange={(group) => change({ group })}
            />
          )}
          <div className="relative min-w-60 flex-1 sm:max-w-sm">
            <label htmlFor="class-search" className="sr-only">
              Find a class
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              id="class-search"
              type="search"
              className="ps-11"
              placeholder="Find a class, room or teacher"
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
        </div>
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>

        {levels.isPending || classes.isPending ? (
          <div role="status" aria-label="Loading classes" className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : levels.isError || classes.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the classes">
            {levels.error?.message ?? classes.error?.message}
          </Alert>
        ) : groups.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface-raised px-6 py-12 text-center font-sans text-body-sm text-muted">
            {!unfiltered
              ? "No class matches."
              : teaching
                ? "You aren’t class teacher of a class, or teaching a subject in one, yet. Ask your School Admin if you should be."
                : "No grade levels yet. Add the first one."}
          </p>
        ) : (
          groups.map(({ level, classes: items }) => (
            <section
              key={level.id}
              aria-labelledby={`level-${level.id}`}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id={`level-${level.id}`}
                  className="font-display text-display-md text-ink sm:me-auto"
                >
                  {level.name}
                </h2>
                {canCreate && (
                  <Button
                    variant="ghost"
                    className="text-success"
                    onClick={() => open(() => setClassTarget({ kind: "add", level: level.id }))}
                  >
                    <Plus aria-hidden="true" /> <span aria-hidden="true">Add section</span>
                    <span className="sr-only">{`Add a section to ${level.name}`}</span>
                  </Button>
                )}
                <LevelMenu
                  level={level}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onEdit={() => open(() => setLevelTarget({ level }))}
                  onDelete={() => open(() => setDeleting({ kind: "level", level }))}
                />
              </div>
              {items.length === 0 ? (
                <p className="font-sans text-body-sm text-muted">No sections yet.</p>
              ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                  {items.map((item) => (
                    <li key={item.id}>
                      <ClassCard item={item} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))
        )}
      </div>

      <ClassDialog
        target={classTarget}
        levels={levelList}
        onOpenChange={(isOpen) => {
          if (!isOpen) setClassTarget(null);
        }}
        onDone={setMessage}
      />
      <LevelDialog
        open={levelTarget !== null}
        level={levelTarget?.level ?? null}
        groups={levels.data?.groups ?? []}
        onOpenChange={(isOpen) => {
          if (!isOpen) setLevelTarget(null);
        }}
        onDone={setMessage}
      />
      <DeleteDialog
        target={deleting}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleting(null);
        }}
        onDone={setMessage}
      />
    </>
  );
}

/** Classes & sections (06/02). */
export function ClassesPage() {
  return (
    <RequiresAccess module="classes">
      <ClassesList />
    </RequiresAccess>
  );
}
