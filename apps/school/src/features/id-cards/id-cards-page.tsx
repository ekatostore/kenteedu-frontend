"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Barcode, Download, Printer, QrCode } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { SchoolMark } from "@/features/school/school-mark";
import { useSchoolBrand } from "@/features/school/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { useClassOptions, useStudents, type StudentRow } from "@/features/students/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";
import { count } from "@/lib/format";

import {
  cardOptionsFrom,
  cardQuery,
  cardSearch,
  cardsLine,
  LAYOUTS,
  pageCount,
  SIDES,
  type CardOptions,
} from "./id-cards";

const PDF = "application/pdf, application/json";
const PREVIEW_CARDS = 8;

function CardShell({ children }: { children: ReactNode }) {
  const brand = useSchoolBrand();
  const { account } = useSession();
  const year = account.calendar?.year.short_name || account.calendar?.year.name || "";
  const name = brand.data?.name ?? account.school.name;
  return (
    <div className="flex aspect-[85.6/54] w-full max-w-[26rem] flex-col overflow-hidden rounded-2xl bg-surface-raised shadow-md">
      <div className="flex items-center gap-3 bg-brand px-4 py-3 text-brand-foreground">
        <SchoolMark
          name={name}
          initial={brand.data?.initial}
          logoUrl={brand.data?.logo_url}
          className="size-9 text-body"
        />
        <div className="min-w-0">
          <p className="truncate font-display text-body font-bold">{name}</p>
          <p className="font-sans text-micro tracking-[0.16em] text-accent uppercase">
            {year ? `Student ID · ${year}` : "Student ID"}
          </p>
        </div>
      </div>
      <KenteStripe size="xs" />
      <div className="flex flex-1 items-center gap-4 px-4 py-3">{children}</div>
    </div>
  );
}

function FrontCard({ student, qr }: { student: StudentRow; qr: boolean }) {
  const Code = qr ? QrCode : Barcode;
  return (
    <CardShell>
      <Avatar name={student.full_name} colorKey={student.id} className="size-20 text-title" />
      <dl className="min-w-0 flex-1 font-sans text-caption text-ink">
        <dt className="sr-only">Name</dt>
        <dd className="truncate text-body font-bold">{student.full_name}</dd>
        <dt className="sr-only">Admission number</dt>
        <dd className="text-muted">{student.admission_number || "—"}</dd>
        <div className="flex gap-1">
          <dt>Class:</dt>
          <dd className="font-bold">{student.school_class?.name ?? "—"}</dd>
        </div>
        <div className="flex gap-1">
          <dt>Guardian:</dt>
          <dd className="font-bold">{student.guardian?.phone || "—"}</dd>
        </div>
      </dl>
      <Code aria-hidden="true" className="size-16 shrink-0 text-ink" strokeWidth={1.25} />
    </CardShell>
  );
}

function BackCard() {
  const brand = useSchoolBrand();
  const { account } = useSession();
  const name = brand.data?.name ?? account.school.name;
  const year = account.calendar?.year.short_name || account.calendar?.year.name || "this year";
  return (
    <CardShell>
      <div className="font-sans text-caption text-ink-soft">
        <p className="font-bold text-ink">{`This card belongs to ${name}. Valid for ${year} only.`}</p>
        <p className="mt-1">If found, please return it to the school.</p>
        {brand.data?.address && <p className="mt-1">{brand.data.address}</p>}
      </div>
    </CardShell>
  );
}

function Toolbar({
  options,
  classId,
  onChange,
}: {
  options: CardOptions;
  classId: string;
  onChange: (next: Partial<CardOptions>) => void;
}) {
  const classes = useClassOptions();
  const select = (id: string, label: string, control: ReactNode) => (
    <div className="flex min-h-12 items-center gap-2 rounded-xl border border-field bg-surface-raised ps-3">
      <label htmlFor={id} className="font-sans text-body-sm text-muted">
        {label}
      </label>
      {control}
    </div>
  );
  const bare = "min-h-11 w-auto border-0 bg-transparent font-bold shadow-none";
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      {select(
        "card-class",
        "Class",
        <NativeSelect
          id="card-class"
          className={bare}
          value={classId}
          onChange={(event) => onChange({ class: event.target.value })}
        >
          {(classes.data ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>,
      )}
      {select(
        "card-layout",
        "Layout",
        <NativeSelect
          id="card-layout"
          className={bare}
          value={options.layout}
          onChange={(event) => onChange({ layout: event.target.value as CardOptions["layout"] })}
        >
          {LAYOUTS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </NativeSelect>,
      )}
      {select(
        "card-side",
        "Side",
        <NativeSelect
          id="card-side"
          className={bare}
          value={options.side}
          onChange={(event) => onChange({ side: event.target.value as CardOptions["side"] })}
        >
          {SIDES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </NativeSelect>,
      )}
      <Checkbox
        className="sm:ms-auto"
        checked={options.qr}
        onChange={(event) => onChange({ qr: event.target.checked })}
        label="Include QR code for gate check-in"
        description={options.qr ? undefined : "A barcode of the admission number instead."}
      />
    </div>
  );
}

function CardsPreview({ options, classId }: { options: CardOptions; classId: string }) {
  const students = useStudents({ class: classId, status: "active", page_size: PREVIEW_CARDS });
  if (students.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (students.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the class">
        {students.error.message}
      </Alert>
    );
  }
  const rows = students.data.results;
  if (rows.length === 0) {
    return (
      <p className="rounded-2xl bg-surface-sunken px-6 py-16 text-center font-sans text-body-sm text-muted">
        No active students in this class.
      </p>
    );
  }
  const more = students.data.count - rows.length;
  return (
    <section aria-label="Preview" className="rounded-2xl bg-surface-sunken p-6 sm:p-10">
      <ul className="grid justify-items-center gap-6 md:grid-cols-2">
        {options.side !== "back" &&
          rows.map((student) => (
            <li key={student.id} className="w-full max-w-[26rem]">
              <FrontCard student={student} qr={options.qr} />
            </li>
          ))}
        {options.side === "back" && (
          <li className="w-full max-w-[26rem]">
            <BackCard />
          </li>
        )}
      </ul>
      <p className="mt-6 text-center font-sans text-caption text-muted">
        {[
          more > 0 ? `${count(more)} more in the PDF.` : null,
          options.side === "both"
            ? "Backs print on alternate pages, mirrored for duplex printing."
            : null,
          "Valid-to dates and codes are added in the PDF.",
        ]
          .filter(Boolean)
          .join(" ")}
      </p>
    </section>
  );
}

function IdCards() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const options = cardOptionsFrom(params);
  const classes = useClassOptions();
  const [busy, setBusy] = useState<"download" | "print" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const list = classes.data ?? [];
  const chosen =
    list.find((item) => item.id === options.class) ??
    list.find((item) => item.enrolled > 0) ??
    list[0];
  const classId = chosen?.id ?? "";
  const cards = chosen?.enrolled ?? 0;

  function change(next: Partial<CardOptions>) {
    router.replace(`${pathname}${cardSearch({ ...options, class: classId, ...next })}`, {
      scroll: false,
    });
  }

  async function get(kind: "download" | "print") {
    setBusy(kind);
    setProblem(null);
    const query = cardQuery({ ...options, class: classId });
    try {
      if (kind === "download")
        await downloadFile("v1/students/id-cards/", query, "id-cards.pdf", PDF);
      else await openFile("v1/students/id-cards/", query, PDF);
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  if (classes.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (classes.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the classes">
        {classes.error.message}
      </Alert>
    );
  }
  if (!chosen) {
    return (
      <Alert tone="info" title="No classes yet">
        Add classes in Academic setup, then enroll students.
      </Alert>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <p className="font-sans text-body-sm text-muted sm:me-auto">
          {`${cardsLine(chosen.name, cards)} · ${pageCount(cards, options) === 1 ? "1 page" : `${count(pageCount(cards, options))} pages`}`}
        </p>
        <Button
          variant="outline"
          disabled={cards === 0 || busy !== null}
          loading={busy === "download"}
          loadingText="Preparing…"
          onClick={() => void get("download")}
        >
          <Download aria-hidden="true" /> Download PDF
        </Button>
        <Button
          disabled={cards === 0 || busy !== null}
          loading={busy === "print"}
          loadingText="Preparing…"
          onClick={() => void get("print")}
        >
          <Printer aria-hidden="true" /> Print
        </Button>
      </div>
      {problem && (
        <Alert tone="danger" role="alert" className="mb-4">
          {problem}
        </Alert>
      )}
      <Toolbar options={options} classId={classId} onChange={change} />
      <CardsPreview options={options} classId={classId} />
    </>
  );
}

/** Student ID cards: print preview (05/12). */
export function IdCardsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Academics / Students / ID cards"
        title="Print ID cards"
        description="A class at a time, as a PDF to print on A4 or a card printer"
      />
      <RequiresAccess module="students" action="export">
        <IdCards />
      </RequiresAccess>
    </>
  );
}
