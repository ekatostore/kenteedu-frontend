import { Fragment } from "react";

const PLACEHOLDER = /(\[[^\]]+\])/g;

/** Plain text with [placeholders] highlighted so they are easy to find before launch. */
export function LegalText({ text }: { text: string }) {
  const parts = text.split(PLACEHOLDER);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark
            key={index}
            data-placeholder=""
            className="rounded-sm bg-accent-soft [box-decoration-break:clone] px-1 text-accent-ink"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
