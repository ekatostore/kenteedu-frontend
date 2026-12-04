"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useSubjects } from "@/features/subjects/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useAddCopies,
  useBook,
  useChangeCopy,
  useDeleteBook,
  useLibrary,
  useSaveBook,
  type Book,
} from "./api";
import { CATEGORY_SUGGESTIONS, COPY_TONE, loanLine, parseNumbers } from "./library";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function BackLink() {
  return (
    <Link
      href="/library?tab=catalogue"
      className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Catalogue
    </Link>
  );
}

type BookValues = {
  title: string;
  authors: string;
  isbn: string;
  publisher: string;
  year: string;
  category: string;
  subject: string;
  shelf: string;
  notes: string;
};

function valuesOf(book: Book | null): BookValues {
  return {
    title: book?.title ?? "",
    authors: book?.authors ?? "",
    isbn: book?.isbn ?? "",
    publisher: book?.publisher ?? "",
    year: book?.year ? String(book.year) : "",
    category: book?.category ?? "",
    subject: book?.subject?.id ?? "",
    shelf: book?.shelf ?? "",
    notes: book?.notes ?? "",
  };
}

function BookForm({ book, onSaved }: { book: Book | null; onSaved: (book: Book) => void }) {
  const { can } = useSession();
  const save = useSaveBook();
  const subjects = useSubjects(can("subjects"));
  const [values, setValues] = useState(() => valuesOf(book));
  const [copies, setCopies] = useState("1");
  const [labels, setLabels] = useState("");
  const [titleError, setTitleError] = useState<string | undefined>();
  const set = (next: Partial<BookValues>) => setValues((current) => ({ ...current, ...next }));
  const text = (key: keyof BookValues, label: string, max: number, hint?: string) => (
    <Field
      id={`book-${key}`}
      label={label}
      optional={key !== "title"}
      required={key === "title"}
      hint={hint}
      error={key === "title" ? titleError : undefined}
    >
      {(control) => (
        <Input
          {...control}
          maxLength={max}
          list={key === "category" ? "book-categories" : undefined}
          value={values[key]}
          onChange={(event) => set({ [key]: event.target.value } as Partial<BookValues>)}
        />
      )}
    </Field>
  );
  return (
    <form
      noValidate
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!values.title.trim()) {
          setTitleError("Give the title.");
          return;
        }
        setTitleError(undefined);
        const numbers = parseNumbers(labels);
        save.mutate(
          {
            id: book?.id,
            body: {
              ...values,
              year: values.year ? Number(values.year) : null,
              subject: values.subject || null,
              ...(book ? {} : numbers.length > 0 ? { numbers } : { copies: Number(copies) || 0 }),
            },
          },
          { onSuccess: onSaved },
        );
      }}
    >
      {save.isError && (
        <Alert tone="danger" role="alert">
          {message(save.error)}
        </Alert>
      )}
      <section className={`${card} grid gap-5 sm:grid-cols-2`}>
        <div className="sm:col-span-2">{text("title", "Title", 200)}</div>
        {text("authors", "Author(s)", 200)}
        {text("isbn", "ISBN", 20)}
        {text("publisher", "Publisher", 120)}
        {text("year", "Year", 4)}
        {text("category", "Category", 60, "e.g. Textbook, Novel, Reference")}
        <datalist id="book-categories">
          {CATEGORY_SUGGESTIONS.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {subjects.data?.results && (
          <Field id="book-subject" label="Subject" optional>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.subject}
                onChange={(event) => set({ subject: event.target.value })}
              >
                <option value="">None</option>
                {(subjects.data?.results ?? []).map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
        {text("shelf", "Shelf", 40, "Where it’s kept, e.g. B3")}
        <div className="sm:col-span-2">
          <Field id="book-notes" label="Notes" optional>
            {(control) => (
              <Textarea
                {...control}
                rows={2}
                maxLength={500}
                value={values.notes}
                onChange={(event) => set({ notes: event.target.value })}
              />
            )}
          </Field>
        </div>
      </section>
      {!book && (
        <section className={`${card} grid gap-5 sm:grid-cols-2`}>
          <Field
            id="book-copies"
            label="Copies"
            hint="Numbered for you (LIB-00001…), unless you list the numbers on their labels."
          >
            {(control) => (
              <Input
                {...control}
                type="number"
                min={0}
                max={200}
                value={copies}
                onChange={(event) => setCopies(event.target.value)}
              />
            )}
          </Field>
          <Field
            id="book-labels"
            label="Or the numbers on their labels"
            optional
            hint="One per line, or scan each label."
          >
            {(control) => (
              <Textarea
                {...control}
                rows={3}
                value={labels}
                onChange={(event) => setLabels(event.target.value)}
              />
            )}
          </Field>
        </section>
      )}
      <Button type="submit" className="self-end" loading={save.isPending} loadingText="Saving…">
        {book ? "Save changes" : "Add book"}
      </Button>
    </form>
  );
}

/** Add a book (/library/books/new). */
export function NewBookPage() {
  const router = useRouter();
  return (
    <>
      <PageHeader eyebrow="Operations / Library" title="Add a book" />
      <RequiresAccess module="library" action="create">
        <div className="flex flex-col gap-5">
          <BackLink />
          <BookForm
            book={null}
            onSaved={(book) => router.push(`/library/books/${book.id}?saved=1`)}
          />
        </div>
      </RequiresAccess>
    </>
  );
}

function Copies({ book }: { book: Book }) {
  const add = useAddCopies(book.id);
  const change = useChangeCopy();
  const [count, setCount] = useState("1");
  const problem = add.error ?? change.error;
  return (
    <section aria-labelledby="book-copies-list" className={card}>
      <h2 id="book-copies-list" className="font-display text-title text-ink">
        Copies
      </h2>
      {problem && (
        <Alert tone="danger" role="alert" className="mt-3">
          {message(problem)}
        </Alert>
      )}
      <ul className="mt-4 flex flex-col divide-y divide-line">
        {(book.copy_list ?? []).map((copy) => (
          <li key={copy.id} className="flex flex-wrap items-center gap-3 py-2">
            <span className="min-w-28 font-sans text-body font-bold text-ink">
              {copy.accession_number}
            </span>
            <Badge tone={COPY_TONE[copy.status] ?? "neutral"}>{copy.status_label}</Badge>
            <span className="min-w-0 flex-1 font-sans text-body-sm text-ink-soft">
              {copy.condition}
            </span>
            {copy.status !== "on_loan" && (
              <NativeSelect
                aria-label={`State of ${copy.accession_number}`}
                className="min-h-10 w-auto"
                value={copy.status}
                onChange={(event) =>
                  change.mutate({ id: copy.id, body: { status: event.target.value } })
                }
              >
                <option value="available">Available</option>
                <option value="damaged">Damaged</option>
                <option value="lost">Lost</option>
                <option value="withdrawn">Withdrawn</option>
              </NativeSelect>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate({ copies: Number(count) || 0 });
        }}
      >
        <label className="flex w-28 flex-col gap-1 font-sans text-label text-ink-soft">
          Add copies
          <Input
            type="number"
            min={1}
            max={200}
            value={count}
            onChange={(event) => setCount(event.target.value)}
          />
        </label>
        <Button type="submit" variant="outline" loading={add.isPending} loadingText="Adding…">
          Add
        </Button>
      </form>
    </section>
  );
}

/** One book (/library/books/<id>): details, copies and who has them. */
export function BookPage({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const library = useLibrary();
  const book = useBook(id);
  const remove = useDeleteBook();
  const [notice, setNotice] = useState<string | null>(
    params.get("saved") === "1" ? "The book is added." : null,
  );
  const desk = library.data?.desk ?? false;
  const data = book.data;
  return (
    <>
      <PageHeader
        eyebrow="Operations / Library"
        title={data?.title ?? "Book"}
        description={
          data
            ? [data.authors, `${data.available} of ${data.copies} copies in`]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
      />
      <RequiresAccess module="library">
        <div className="flex flex-col gap-5">
          <BackLink />
          {book.isPending ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : book.isError ? (
            <Alert tone="danger" role="alert">
              {book.error.message}
            </Alert>
          ) : (
            <>
              <div role="status" className={notice ? undefined : "sr-only"}>
                {notice && <Alert tone="success">{notice}</Alert>}
              </div>
              {desk ? (
                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
                  <BookForm
                    key={book.data.id}
                    book={book.data}
                    onSaved={() => setNotice("Saved.")}
                  />
                  <div className="flex flex-col gap-6">
                    <Copies book={book.data} />
                    {(book.data.out ?? []).length > 0 && (
                      <section className={card}>
                        <h2 className="font-display text-title text-ink">Out now</h2>
                        <ul className="mt-3 flex flex-col gap-2 font-sans text-body-sm">
                          {book.data.out?.map((loan) => (
                            <li
                              key={loan.id}
                              className={loan.overdue ? "font-bold text-danger-ink" : "text-ink"}
                            >
                              {`${loan.copy.accession_number} · ${loan.borrower.full_name} · ${loanLine(loan)}`}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                    {remove.isError && (
                      <Alert tone="danger" role="alert">
                        {message(remove.error)}
                      </Alert>
                    )}
                    <Button
                      variant="ghost"
                      className="self-start text-danger-ink"
                      loading={remove.isPending}
                      loadingText="Deleting…"
                      onClick={() =>
                        remove.mutate(book.data.id, {
                          onSuccess: () => router.push("/library?tab=catalogue"),
                        })
                      }
                    >
                      <Trash2 aria-hidden="true" /> Delete book
                    </Button>
                  </div>
                </div>
              ) : (
                <dl className={`${card} grid gap-4 sm:grid-cols-2`}>
                  {(
                    [
                      ["Author(s)", book.data.authors],
                      ["Category", book.data.category],
                      ["Subject", book.data.subject?.name ?? ""],
                      ["Shelf", book.data.shelf],
                      ["ISBN", book.data.isbn],
                      [
                        "Publisher",
                        [book.data.publisher, book.data.year].filter(Boolean).join(", "),
                      ],
                      ["Copies in", `${book.data.available} of ${book.data.copies}`],
                    ] as [string, string][]
                  )
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt className="font-sans text-caption font-bold text-muted uppercase">
                          {label}
                        </dt>
                        <dd className="mt-1 font-sans text-body text-ink">{value}</dd>
                      </div>
                    ))}
                </dl>
              )}
            </>
          )}
        </div>
      </RequiresAccess>
    </>
  );
}
