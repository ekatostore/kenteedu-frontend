import { Download, FileSpreadsheet, FileText } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloads, formatFileSize } from "@/config/downloads";

import { SectionHeading } from "../components/section-heading";

function DownloadCard({
  preview,
  icon,
  meta,
  title,
  body,
  note,
  action,
}: {
  preview: ReactNode;
  icon: ReactNode;
  meta: string;
  title: string;
  body: string;
  note: string;
  action: ReactNode;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface-raised">
      <div className="flex h-60 items-end justify-center overflow-hidden bg-surface-muted px-8 pt-8 sm:h-72">
        {preview}
      </div>
      <div className="flex flex-1 flex-col gap-3.5 p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent-ink [&_svg]:size-4.5">
            {icon}
          </span>
          <Badge>{meta}</Badge>
        </div>
        <h3 className="text-display-md">{title}</h3>
        <p className="text-body text-muted">{body}</p>
        <p className="text-caption text-muted">{note}</p>
        <div className="mt-auto pt-2">{action}</div>
      </div>
    </article>
  );
}

/** A tiny spreadsheet drawing for the template card. Decorative. */
function SheetPreview() {
  const headers = ["Admission no.", "First name", "Surname", "Class"];
  const rows = [
    ["NBA/0412", "Efua", "Owusu", "JHS 2"],
    ["NBA/0077", "Kwame", "Asante", "P4"],
    ["NBA/0150", "Akosua", "Darko", "KG 2"],
    ["", "", "", ""],
  ];
  return (
    <div
      aria-hidden="true"
      className="w-full max-w-[22rem] overflow-hidden rounded-t-xl border border-b-0 border-line bg-surface-raised text-micro shadow-lg"
    >
      <div className="grid grid-cols-[1.3fr_1fr_1fr_0.7fr] bg-brand font-bold text-white">
        {headers.map((header) => (
          <span
            key={header}
            className="truncate border-r border-white/15 px-2 py-2 last:border-r-0"
          >
            {header}
          </span>
        ))}
      </div>
      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className="grid grid-cols-[1.3fr_1fr_1fr_0.7fr] border-t border-line text-ink-soft"
        >
          {row.map((cell, cellIndex) => (
            <span
              key={cellIndex}
              className="h-8 truncate border-r border-line px-2 py-2 last:border-r-0"
            >
              {cell}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Free downloads: a sample report card and the student import template. */
export function Downloads() {
  const { reportCard, importTemplate } = downloads;

  return (
    <section
      id="downloads"
      aria-labelledby="downloads-title"
      className="bg-surface-muted py-section"
    >
      <div className="container-page flex flex-col gap-10">
        <SectionHeading
          id="downloads-title"
          eyebrow="Free downloads"
          title="See the paperwork before you sign up."
          lead="Look at a report card produced by the system, and start getting your records ready for onboarding."
        />

        <Reveal stagger className="grid gap-5 md:grid-cols-2">
          <DownloadCard
            preview={
              <Image
                src={reportCard.preview.src}
                width={reportCard.preview.width}
                height={reportCard.preview.height}
                alt="The sample report card: a terminal report for a made-up JHS 2 pupil with class and exam scores, grades and positions for ten subjects."
                sizes="(min-width: 768px) 22rem, 80vw"
                className="h-auto w-full max-w-[20rem] translate-y-6 rounded-t-lg shadow-lg"
              />
            }
            icon={<FileText aria-hidden="true" />}
            meta={`${reportCard.format} · 1 page · ${formatFileSize(reportCard.bytes)}`}
            title="Sample report card"
            body="A GES-style terminal report for a made-up JHS 2 pupil: class and exam scores, grades, positions, remarks and next term’s fees."
            note="Your reports carry your own crest, subjects and grading scale."
            action={
              <Button asChild variant="brand">
                <a href={reportCard.href} download={reportCard.fileName}>
                  <Download aria-hidden="true" />
                  Download the sample{" "}
                  <span className="sr-only">
                    report card (PDF, {formatFileSize(reportCard.bytes)})
                  </span>
                </a>
              </Button>
            }
          />
          <DownloadCard
            preview={<SheetPreview />}
            icon={<FileSpreadsheet aria-hidden="true" />}
            meta={`${importTemplate.format} · ${formatFileSize(importTemplate.bytes)}`}
            title="Student import template"
            body="One row per pupil, with drop-down lists for class, gender and relationship. Fill it in and our team imports everything for you."
            note="Opens in Excel, Google Sheets and LibreOffice."
            action={
              <Button asChild variant="brand">
                <a href={importTemplate.href} download={importTemplate.fileName}>
                  <Download aria-hidden="true" />
                  Download the template{" "}
                  <span className="sr-only">(Excel, {formatFileSize(importTemplate.bytes)})</span>
                </a>
              </Button>
            }
          />
        </Reveal>
      </div>
    </section>
  );
}
