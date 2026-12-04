"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Download, FileStack, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { useClasses } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { useSearchBox } from "@/lib/use-search-box";

import { useInvoices } from "./api";
import { INVOICE_FILTERS } from "./fees";
import { FeesFrame } from "./fees-frame";
import { InvoiceTable } from "./invoice-table";
import { TermPicker } from "./overview-page";

const card = "flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

function Invoices() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const term = params.get("term") ?? "";
  const status = params.get("status") ?? "";
  const className = params.get("class") ?? "";
  const q = params.get("q") ?? "";
  const page = params.get("page") ?? "";
  const query = {
    term: term || undefined,
    status: status || undefined,
    class: className || undefined,
    q: q || undefined,
  };
  const list = useInvoices({ ...query, page: page || undefined });
  const classes = useClasses({});
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Record<string, string>) => {
      const search = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) search.set(key, value);
        else search.delete(key);
      }
      const text = search.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback(
    (value: string) => change({ q: value.trim(), page: "" }),
    [change],
  );
  const [typed, setTyped] = useSearchBox(q, applySearch);

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/fees/invoices/export/", query, "invoices.csv");
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setExporting(false);
    }
  }

  const classNames = [...new Set((classes.data?.results ?? []).map((item) => item.name))];

  return (
    <section aria-label="Invoices" className={card}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <label htmlFor="invoice-search" className="sr-only">
            Search invoices
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="invoice-search"
            type="search"
            className="ps-11"
            placeholder="Invoice number, student or admission number"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="invoice-status" className="font-sans text-label text-muted">
            Status
          </label>
          <NativeSelect
            id="invoice-status"
            className="w-auto min-w-40"
            value={status}
            onChange={(event) => change({ status: event.target.value, page: "" })}
          >
            {INVOICE_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        {classNames.length > 0 && (
          <div className="flex flex-col gap-1">
            <label htmlFor="invoice-class" className="font-sans text-label text-muted">
              Class
            </label>
            <NativeSelect
              id="invoice-class"
              className="w-auto min-w-32"
              value={className}
              onChange={(event) => change({ class: event.target.value, page: "" })}
            >
              <option value="">All</option>
              {classNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}
        <TermPicker
          id="invoice-term"
          value={term}
          onChange={(next) => change({ term: next, page: "" })}
        />
        {can("fees", "export") && (
          <Button
            variant="outline"
            className="ms-auto"
            loading={exporting}
            loadingText="Exporting…"
            onClick={() => void exportCsv()}
          >
            <Download aria-hidden="true" /> Export
          </Button>
        )}
      </div>
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {list.isPending ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the invoices">
          {list.error.message}
        </Alert>
      ) : list.data.results.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">
          {q || status || className
            ? "No invoice matches."
            : "No invoices for this term yet. Generate them from the active fee structures."}
        </p>
      ) : (
        <>
          <InvoiceTable rows={list.data.results} caption="Invoices" />
          <Pagination
            page={list.data.page}
            pageSize={list.data.page_size}
            count={list.data.count}
            totalPages={list.data.total_pages}
            noun="invoices"
            onPageChange={(next) => change({ page: String(next) })}
          />
        </>
      )}
    </section>
  );
}

/** Invoices (08/01, 08/12). */
export function InvoicesPage() {
  const { can } = useSession();
  return (
    <FeesFrame
      tab="invoices"
      description="Each student’s bill for the term, with what’s been paid."
      actions={
        <div className="flex flex-wrap gap-2">
          {can("fees", "create") && (
            <Button asChild variant="outline">
              <Link href="/fees/invoices/generate">
                <FileStack aria-hidden="true" /> Generate term invoices
              </Link>
            </Button>
          )}
          {can("fees", "create") && (
            <Button asChild>
              <Link href="/fees/payments/new">
                <Plus aria-hidden="true" /> Record payment
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <Invoices />
    </FeesFrame>
  );
}
