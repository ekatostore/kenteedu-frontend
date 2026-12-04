"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Switch } from "@repo/ui/switch";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useBooks,
  useLibrary,
  useLoanAction,
  useLoans,
  useSaveLibrarySettings,
  type LibraryOverview,
} from "./api";
import { Desk } from "./desk";
import { loanLine } from "./library";

type Tab = "desk" | "catalogue" | "loans" | "settings";

const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";
const card = "rounded-2xl border border-line bg-surface-raised p-5";

function useQueryState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const change = useCallback(
    (next: Record<string, string>) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) query.set(key, value);
        else query.delete(key);
      }
      const text = query.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  return { params, change };
}

function SearchBox({
  id,
  label,
  value,
  onSearch,
}: {
  id: string;
  label: string;
  value: string;
  onSearch: (value: string) => void;
}) {
  const [typed, setTyped] = useState(value);
  return (
    <form
      role="search"
      className="relative min-w-60 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(typed.trim());
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
      />
      <Input
        id={id}
        type="search"
        className="ps-11"
        placeholder={label}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => onSearch(typed.trim())}
      />
    </form>
  );
}

function Catalogue({ overview }: { overview: LibraryOverview }) {
  const { params, change } = useQueryState();
  const query = {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    available: params.get("available") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const books = useBooks(query);
  return (
    <section aria-label="Catalogue" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <SearchBox
          id="books-q"
          label="Title, author, ISBN or copy number"
          value={query.q ?? ""}
          onSearch={(q) => change({ q, page: "" })}
        />
        {overview.categories.length > 0 && (
          <NativeSelect
            aria-label="Category"
            className="w-auto min-w-40"
            value={query.category ?? ""}
            onChange={(event) => change({ category: event.target.value, page: "" })}
          >
            <option value="">Every category</option>
            {overview.categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </NativeSelect>
        )}
        <Checkbox
          label="Only books in"
          checked={query.available === "1"}
          onChange={(event) => change({ available: event.target.checked ? "1" : "", page: "" })}
        />
      </div>
      <div className="mt-5">
        {books.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : books.isError ? (
          <Alert tone="danger" role="alert">
            {books.error.message}
          </Alert>
        ) : books.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {query.q || query.category ? "No books match." : "No books in the catalogue yet."}
          </p>
        ) : (
          <>
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[40rem]">
                <caption className="sr-only">Books</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>Title</th>
                    <th className={th}>Category</th>
                    <th className={th}>Shelf</th>
                    <th className={th}>In</th>
                  </tr>
                </thead>
                <tbody>
                  {books.data.results.map((book) => (
                    <tr key={book.id} className="border-b border-line last:border-0">
                      <td className={td}>
                        <Link
                          href={`/library/books/${book.id}`}
                          className="font-bold underline-offset-2 hover:underline"
                        >
                          {book.title}
                        </Link>
                        {book.authors && (
                          <span className="block text-ink-soft">{book.authors}</span>
                        )}
                      </td>
                      <td className={td}>{book.category || "—"}</td>
                      <td className={td}>{book.shelf || "—"}</td>
                      <td className={td}>
                        <Badge tone={book.available > 0 ? "success" : "neutral"}>
                          {`${book.available} of ${book.copies}`}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {books.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={books.data.page}
                pageSize={books.data.page_size}
                count={books.data.count}
                totalPages={books.data.total_pages}
                noun="books"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

const SHOW_CHIPS = [
  { value: "out", label: "On loan" },
  { value: "overdue", label: "Overdue" },
  { value: "back", label: "Returned" },
  { value: "all", label: "All" },
];

function Loans({ desk }: { desk: boolean }) {
  const { params, change } = useQueryState();
  const query = {
    show: params.get("show") ?? "out",
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const loans = useLoans(query);
  const action = useLoanAction();
  return (
    <section aria-label="Loans" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        {desk && (
          <SearchBox
            id="loans-q"
            label="Book, copy number or borrower"
            value={query.q ?? ""}
            onSearch={(q) => change({ q, page: "" })}
          />
        )}
        <FilterChips
          label="Show"
          chips={SHOW_CHIPS}
          value={query.show}
          onChange={(value) => change({ show: value === "out" ? "" : value, page: "" })}
        />
      </div>
      {action.isError && (
        <Alert tone="danger" role="alert" className="mt-4">
          {action.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <div className="mt-5">
        {loans.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : loans.isError ? (
          <Alert tone="danger" role="alert">
            {loans.error.message}
          </Alert>
        ) : loans.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">No loans to show.</p>
        ) : (
          <>
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[44rem]">
                <caption className="sr-only">Loans</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>Book</th>
                    <th className={th}>Borrower</th>
                    <th className={th}>When</th>
                    {desk && (
                      <th className={th}>
                        <span className="sr-only">Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {loans.data.results.map((loan) => (
                    <tr key={loan.id} className="border-b border-line last:border-0">
                      <td className={td}>
                        <span className="font-bold">{loan.copy.book.title}</span>
                        <span className="block text-ink-soft">{loan.copy.accession_number}</span>
                      </td>
                      <td className={td}>
                        {loan.borrower.full_name}
                        <span className="block text-ink-soft">{loan.borrower.detail}</span>
                      </td>
                      <td className={cn(td, loan.overdue && "font-bold text-danger-ink")}>
                        {loanLine(loan)}
                        {loan.charge && (
                          <span className="block font-normal text-ink-soft">
                            {`Charged GH₵ ${loan.charge}${loan.charged_on_invoice ? ` on ${loan.charged_on_invoice}` : ""}`}
                          </span>
                        )}
                      </td>
                      {desk && (
                        <td className={cn(td, "text-right")}>
                          {loan.outcome === "out" && (
                            <span className="inline-flex flex-wrap justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => action.mutate({ id: loan.id, action: "renew" })}
                              >
                                Renew
                                <span className="sr-only">{` ${loan.copy.accession_number}`}</span>
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => action.mutate({ id: loan.id, action: "return" })}
                              >
                                Return
                                <span className="sr-only">{` ${loan.copy.accession_number}`}</span>
                              </Button>
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {loans.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={loans.data.page}
                pageSize={loans.data.page_size}
                count={loans.data.count}
                totalPages={loans.data.total_pages}
                noun="loans"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

function Settings({ overview }: { overview: LibraryOverview }) {
  const save = useSaveLibrarySettings();
  const [values, setValues] = useState(() => ({
    student_limit: String(overview.settings.student_limit),
    student_days: String(overview.settings.student_days),
    staff_limit: String(overview.settings.staff_limit),
    staff_days: String(overview.settings.staff_days),
    prefix: overview.settings.prefix,
    reminders: overview.settings.reminders,
  }));
  const number = (
    key: "student_limit" | "student_days" | "staff_limit" | "staff_days",
    label: string,
  ) => (
    <Field id={`library-${key}`} label={label}>
      {(control) => (
        <Input
          {...control}
          type="number"
          min={key.endsWith("limit") ? 0 : 1}
          value={values[key]}
          onChange={(event) => setValues({ ...values, [key]: event.target.value })}
        />
      )}
    </Field>
  );
  return (
    <form
      className={`${card} flex max-w-3xl flex-col gap-5`}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({
          student_limit: Number(values.student_limit),
          student_days: Number(values.student_days),
          staff_limit: Number(values.staff_limit),
          staff_days: Number(values.staff_days),
          prefix: values.prefix.trim(),
          reminders: values.reminders,
        });
      }}
    >
      {save.isError && (
        <Alert tone="danger" role="alert">
          {save.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      {save.isSuccess && <Alert tone="success">Library settings saved.</Alert>}
      <div className="grid gap-5 sm:grid-cols-2">
        {number("student_limit", "Books a student may have")}
        {number("student_days", "For how many days")}
        {number("staff_limit", "Books a member of staff may have")}
        {number("staff_days", "For how many days")}
        <Field
          id="library-prefix"
          label="Copy number prefix"
          hint={`The next copy added gets ${overview.settings.next_number}.`}
        >
          {(control) => (
            <Input
              {...control}
              maxLength={10}
              value={values.prefix}
              onChange={(event) => setValues({ ...values, prefix: event.target.value })}
            />
          )}
        </Field>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
        <div className="font-sans">
          <p className="text-body font-bold text-ink">Overdue reminders</p>
          <p className="text-body-sm text-ink-soft">
            The day after a book is due, then weekly: to the member of staff, or to the student and
            their family in the app.
          </p>
        </div>
        <Switch
          label="Overdue reminders"
          checked={values.reminders}
          onCheckedChange={(checked) => setValues({ ...values, reminders: checked })}
        />
      </div>
      <Button type="submit" className="self-end" loading={save.isPending} loadingText="Saving…">
        Save settings
      </Button>
    </form>
  );
}

function Library() {
  const { account } = useSession();
  const { params, change } = useQueryState();
  const overview = useLibrary();
  const data = overview.data;
  const desk = data?.desk ?? false;
  const tabs: { key: Tab; label: string }[] = desk
    ? [
        { key: "desk", label: "Desk" },
        { key: "catalogue", label: "Catalogue" },
        { key: "loans", label: "Loans" },
        { key: "settings", label: "Settings" },
      ]
    : [
        {
          key: "loans",
          label: account.role.kind === "parent" ? "Your children’s loans" : "Your loans",
        },
        { key: "catalogue", label: "Catalogue" },
      ];
  const asked = params.get("tab");
  const tab = tabs.find((item) => item.key === asked)?.key ?? tabs[0]?.key ?? "catalogue";
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Library"
        description={
          desk
            ? "Lend and take back books, the catalogue and who has what."
            : "Find a book, and see what’s out and when it’s due back."
        }
        actions={
          desk ? (
            <Button asChild>
              <Link href="/library/books/new">
                <Plus aria-hidden="true" /> Add book
              </Link>
            </Button>
          ) : undefined
        }
      />
      {overview.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : overview.isError ? (
        <Alert tone="danger" role="alert">
          {overview.error.message}
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          {desk && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Titles"
                value={String(overview.data.summary.titles)}
                detail={`${overview.data.summary.copies} copies`}
              />
              <StatCard label="In" value={String(overview.data.summary.available)} bar="green" />
              <StatCard label="On loan" value={String(overview.data.summary.on_loan)} />
              <StatCard
                label="Overdue"
                value={String(overview.data.summary.overdue)}
                bar={overview.data.summary.overdue > 0 ? "red" : "ink"}
              />
            </div>
          )}
          <nav aria-label="Library" className="tab-strip">
            <ul className="flex min-w-max gap-2">
              {tabs.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-current={item.key === tab ? "page" : undefined}
                    onClick={() =>
                      change({
                        tab: item.key === tabs[0]?.key ? "" : item.key,
                        q: "",
                        page: "",
                        show: "",
                      })
                    }
                    className={cn(
                      "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                      item.key === tab
                        ? "border-accent font-bold text-ink"
                        : "border-transparent text-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          {tab === "desk" && <Desk />}
          {tab === "catalogue" && <Catalogue key="catalogue" overview={overview.data} />}
          {tab === "loans" && <Loans key="loans" desk={desk} />}
          {tab === "settings" && <Settings overview={overview.data} />}
        </div>
      )}
    </>
  );
}

/** Library (/library): the desk, catalogue, loans and settings; others see their loans. */
export function LibraryPage() {
  return (
    <RequiresAccess module="library">
      <Library />
    </RequiresAccess>
  );
}
