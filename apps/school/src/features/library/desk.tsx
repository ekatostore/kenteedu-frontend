"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Search, X } from "lucide-react";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import {
  findCopy,
  useBorrowers,
  useLend,
  useLoanAction,
  useLoans,
  type Borrower,
  type Loan,
} from "./api";
import { loanLine, parseNumbers } from "./library";

const card = "flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function useSettled(value: string, delay = 300) {
  const [settled, setSettled] = useState(value);
  const [timer, setTimer] = useState<number | null>(null);
  return {
    settled,
    set: (next: string) => {
      if (timer) window.clearTimeout(timer);
      setTimer(window.setTimeout(() => setSettled(next), delay));
    },
  };
}

function Lend({ onDone }: { onDone: (text: string) => void }) {
  const [typed, setTyped] = useState("");
  const search = useSettled("");
  const found = useBorrowers(search.settled);
  const [borrower, setBorrower] = useState<Borrower | null>(null);
  const [numbers, setNumbers] = useState<string[]>([]);
  const [scan, setScan] = useState("");
  const [dueOn, setDueOn] = useState("");
  const lend = useLend();
  const current = useLoans(
    borrower ? { [borrower.kind]: borrower.id, show: "out" } : {},
    borrower !== null,
  );

  function addScanned() {
    const more = parseNumbers(scan).filter((number) => !numbers.includes(number));
    setNumbers([...numbers, ...more]);
    setScan("");
  }

  return (
    <section aria-labelledby="desk-lend" className={card}>
      <h2 id="desk-lend" className="font-display text-title text-ink">
        Lend
      </h2>
      {lend.isError && (
        <Alert tone="danger" role="alert">
          {message(lend.error)}
        </Alert>
      )}
      {borrower ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
          <Avatar name={borrower.full_name} colorKey={borrower.id} />
          <span className="flex min-w-0 flex-1 flex-col font-sans">
            <span className="text-body font-bold text-ink">{borrower.full_name}</span>
            <span className="text-body-sm text-ink-soft">
              {`${borrower.detail} · ${current.data?.count ?? borrower.on_loan} of ${borrower.limit} out`}
            </span>
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setBorrower(null);
              setNumbers([]);
              lend.reset();
            }}
          >
            <X aria-hidden="true" /> Change
          </Button>
          {(current.data?.results ?? []).length > 0 && (
            <ul className="w-full font-sans text-body-sm text-ink-soft">
              {current.data?.results.map((loan) => (
                <li
                  key={loan.id}
                  className={loan.overdue ? "font-bold text-danger-ink" : undefined}
                >
                  {`${loan.copy.accession_number} · ${loan.copy.book.title} · ${loanLine(loan)}`}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor="lend-who" className="font-sans text-label text-ink-soft">
            Borrower
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              id="lend-who"
              type="search"
              className="ps-11"
              autoComplete="off"
              placeholder="Student or staff name, admission number or staff ID"
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                search.set(event.target.value.trim());
              }}
            />
          </div>
          {search.settled.length >= 2 && (
            <ul className="flex flex-col rounded-xl border border-line">
              {(found.data?.results ?? []).length === 0 ? (
                <li className="px-4 py-3 font-sans text-body-sm text-muted">
                  {found.isPending ? "Searching…" : "Nobody matches."}
                </li>
              ) : (
                found.data?.results.map((row) => (
                  <li key={`${row.kind}-${row.id}`} className="border-b border-line last:border-0">
                    <button
                      type="button"
                      className="hover-tint flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left font-sans"
                      onClick={() => {
                        setBorrower(row);
                        setTyped("");
                      }}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-body font-bold text-ink">{row.full_name}</span>
                        <span className="text-body-sm text-ink-soft">{row.detail}</span>
                      </span>
                      <span className="text-body-sm text-ink-soft">{`${row.on_loan} of ${row.limit} out`}</span>
                      {row.overdue > 0 && <Badge tone="danger">Overdue</Badge>}
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}
      {borrower && (
        <>
          <Field
            id="lend-scan"
            label="Copy numbers"
            hint="Scan each label, or type the number and press Enter."
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={scan}
                onChange={(event) => setScan(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addScanned();
                  }
                }}
                onBlur={addScanned}
              />
            )}
          </Field>
          {numbers.length > 0 && (
            <ul aria-label="To lend" className="flex flex-wrap gap-2">
              {numbers.map((number) => (
                <li
                  key={number}
                  className="inline-flex items-center gap-1 rounded-full border border-line py-1 ps-3 pe-1 font-sans text-body-sm text-ink"
                >
                  {number}
                  <button
                    type="button"
                    className="hover-tint inline-flex size-8 items-center justify-center rounded-full"
                    onClick={() => setNumbers(numbers.filter((item) => item !== number))}
                  >
                    <X aria-hidden="true" className="size-4" />
                    <span className="sr-only">{`Remove ${number}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Field
            id="lend-due"
            label="Due back"
            optional
            hint="Leave empty for the usual loan period."
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                value={dueOn}
                onChange={(event) => setDueOn(event.target.value)}
              />
            )}
          </Field>
          <Button
            className="self-start"
            disabled={numbers.length === 0}
            loading={lend.isPending}
            loadingText="Lending…"
            onClick={() =>
              lend.mutate(
                { [borrower.kind]: borrower.id, numbers, due_on: dueOn || null },
                {
                  onSuccess: ({ results }) => {
                    const first = results[0];
                    const books = `${results.length} ${results.length === 1 ? "book" : "books"}`;
                    onDone(
                      `${books} lent to ${borrower.full_name}${first ? `, ${loanLine(first).toLowerCase()}` : ""}.`,
                    );
                    setNumbers([]);
                    setBorrower(null);
                  },
                },
              )
            }
          >
            {numbers.length > 1 ? `Lend ${numbers.length} books` : "Lend"}
          </Button>
        </>
      )}
    </section>
  );
}

function Return({ onDone }: { onDone: (text: string) => void }) {
  const [number, setNumber] = useState("");
  const [loan, setLoan] = useState<Loan | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [damaged, setDamaged] = useState(false);
  const [note, setNote] = useState("");
  const [charge, setCharge] = useState("");
  const action = useLoanAction();

  async function look() {
    const value = number.trim();
    if (!value) return;
    setProblem(null);
    setLoan(null);
    setLooking(true);
    try {
      const copy = await findCopy(value);
      if (copy.loan) setLoan(copy.loan);
      else
        setProblem(
          `${copy.accession_number} (${copy.book.title}) isn’t on loan: it’s ${copy.status_label.toLowerCase()}.`,
        );
    } catch (failure) {
      setProblem(message(failure));
    } finally {
      setLooking(false);
    }
  }

  function finish(text: string) {
    onDone(text);
    setLoan(null);
    setNumber("");
    setDamaged(false);
    setNote("");
    setCharge("");
  }

  return (
    <section aria-labelledby="desk-return" className={card}>
      <h2 id="desk-return" className="font-display text-title text-ink">
        Return
      </h2>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void look();
        }}
      >
        <label className="flex min-w-48 flex-1 flex-col gap-1 font-sans text-label text-ink-soft">
          Copy number
          <Input
            autoComplete="off"
            placeholder="Scan the label"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
          />
        </label>
        <Button type="submit" variant="outline" loading={looking} loadingText="Finding…">
          Find
        </Button>
      </form>
      {problem && (
        <Alert tone="warning" role="alert">
          {problem}
        </Alert>
      )}
      {action.isError && (
        <Alert tone="danger" role="alert">
          {message(action.error)}
        </Alert>
      )}
      {loan && (
        <div className="flex flex-col gap-4 rounded-xl border border-line p-4">
          <div className="font-sans">
            <p className="text-body font-bold text-ink">{`${loan.copy.book.title} · ${loan.copy.accession_number}`}</p>
            <p
              className={
                loan.overdue
                  ? "text-body-sm font-bold text-danger-ink"
                  : "text-body-sm text-ink-soft"
              }
            >
              {`${loan.borrower.full_name}${loan.borrower.detail ? ` (${loan.borrower.detail})` : ""} · ${loanLine(loan)}`}
            </p>
          </div>
          <Checkbox
            label="Returned damaged"
            checked={damaged}
            onChange={(event) => setDamaged(event.target.checked)}
          />
          {damaged && (
            <Field id="return-note" label="What’s wrong" optional>
              {(control) => (
                <Input
                  {...control}
                  maxLength={200}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
          )}
          {(damaged || loan.borrower.kind === "student") && (
            <Field
              id="return-charge"
              label="Charge (GH₵)"
              optional
              hint={
                loan.borrower.kind === "student"
                  ? "For a damaged or lost book: added to the student’s fees invoice."
                  : "Noted on the loan for the office."
              }
            >
              {(control) => (
                <Input
                  {...control}
                  inputMode="decimal"
                  value={charge}
                  onChange={(event) => setCharge(event.target.value)}
                />
              )}
            </Field>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              loading={action.isPending && action.variables?.action === "return"}
              loadingText="Saving…"
              onClick={() =>
                action.mutate(
                  {
                    id: loan.id,
                    action: "return",
                    body: { damaged, note, charge: damaged && charge ? charge : null },
                  },
                  {
                    onSuccess: () =>
                      finish(`${loan.copy.book.title} is back${damaged ? " (damaged)" : ""}.`),
                  },
                )
              }
            >
              {damaged ? "Return damaged" : "Return"}
            </Button>
            <Button
              variant="outline"
              loading={action.isPending && action.variables?.action === "renew"}
              loadingText="Renewing…"
              onClick={() =>
                action.mutate(
                  { id: loan.id, action: "renew" },
                  {
                    onSuccess: (renewed) =>
                      finish(
                        `${loan.copy.book.title} renewed: ${loanLine(renewed).toLowerCase()}.`,
                      ),
                  },
                )
              }
            >
              Renew
            </Button>
            <Button
              variant="ghost"
              className="text-danger-ink"
              loading={action.isPending && action.variables?.action === "lost"}
              loadingText="Saving…"
              onClick={() =>
                action.mutate(
                  { id: loan.id, action: "lost", body: { note, charge: charge || null } },
                  { onSuccess: () => finish(`${loan.copy.book.title} is recorded as lost.`) },
                )
              }
            >
              Mark lost
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

/** The library desk: lend to a borrower, take books back, renew, record lost books. */
export function Desk() {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-5">
      <div role="status" className={notice ? undefined : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Lend onDone={setNotice} />
        <Return onDone={setNotice} />
      </div>
    </div>
  );
}
