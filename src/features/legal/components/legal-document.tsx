import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { PageHero } from "@/components/layout/page-hero";
import { Alert } from "@/components/ui/alert";
import { Disclosure } from "@/components/ui/disclosure";

import { legalDocumentList } from "../content";
import type { LegalBlock, LegalDocument, LegalSection } from "../types";
import { LegalText } from "./legal-text";

function formatUpdated(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <LegalText text={block} />
      </p>
    );
  }
  if ("list" in block) {
    return (
      <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-success">
        {block.list.map((item) => (
          <li key={item} className="pl-1">
            <LegalText text={item} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p className="rounded-xl bg-success-soft px-5 py-4 text-success-ink">
      <span className="font-bold">In short: </span>
      <LegalText text={block.summary} />
    </p>
  );
}

function TableOfContents({ sections }: { sections: readonly LegalSection[] }) {
  return (
    <ol className="flex flex-col border-l border-line text-body-sm">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="-ml-px flex gap-2 border-l-2 border-transparent py-1.5 pl-4 text-muted hover:border-field hover:text-ink"
          >
            <span className="tabular-nums">{index + 1}.</span>
            <span>{section.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Layout shared by the terms, privacy notice and data processing terms. */
export function LegalDocumentView({ document }: { document: LegalDocument }) {
  const draft = document.status === "draft";
  const related = legalDocumentList.filter((item) => item.slug !== document.slug);

  return (
    <>
      <PageHero eyebrow="Legal" title={document.title} lead={document.summary}>
        <p className="text-body-sm font-semibold text-on-dark">
          {draft || !document.lastUpdated
            ? "Draft — not yet in force"
            : `Last updated ${formatUpdated(document.lastUpdated)}`}
        </p>
      </PageHero>

      <div className="container-page grid items-start gap-8 py-10 md:py-14 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[17rem_minmax(0,1fr)]">
        {/* Phones and tablets: collapsed. Large screens: a sticky list beside the text. */}
        <Disclosure summary="On this page" className="lg:hidden">
          <nav aria-label="On this page">
            <TableOfContents sections={document.sections} />
          </nav>
        </Disclosure>
        <nav aria-labelledby="toc-title" className="sticky top-28 hidden lg:block">
          <h2 id="toc-title" className="mb-3 font-sans text-label text-ink-soft">
            On this page
          </h2>
          <TableOfContents sections={document.sections} />
        </nav>

        <article className="flex max-w-[44rem] min-w-0 flex-col gap-10">
          {draft && (
            <Alert tone="warning" title="Draft for legal review">
              This text has not been approved yet and is not in force. Highlighted items in
              [brackets] still need details.
            </Alert>
          )}

          {document.sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="flex flex-col gap-4 text-body text-ink-soft"
            >
              <h2 id={`${section.id}-title`} className="text-display-md text-ink">
                <span className="text-muted tabular-nums">{index + 1}.</span> {section.title}
              </h2>
              {section.blocks.map((block, blockIndex) => (
                <Block key={blockIndex} block={block} />
              ))}
            </section>
          ))}

          <aside
            aria-labelledby="related-title"
            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-6"
          >
            <h2 id="related-title" className="font-sans text-title text-ink">
              Related documents
            </h2>
            <ul className="flex flex-col gap-2 text-body-sm">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/${item.slug}`}
                    className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-ink underline underline-offset-2"
                  >
                    {item.title}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/contact"
                  className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-ink underline underline-offset-2"
                >
                  Questions? Contact us
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </li>
            </ul>
          </aside>
        </article>
      </div>
    </>
  );
}
