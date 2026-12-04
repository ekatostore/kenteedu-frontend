import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LegalText } from "./components/legal-text";
import { legalDocumentList } from "./content";
import { legalMetadata } from "./metadata";

describe("legal documents", () => {
  it.each(legalDocumentList.map((document) => [document.slug, document] as const))(
    "%s has unique, URL-safe section ids",
    (_slug, document) => {
      const ids = document.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    },
  );

  it("requires a date on every final document", () => {
    for (const document of legalDocumentList) {
      if (document.status === "final") expect(document.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("keeps drafts out of search results", () => {
    for (const document of legalDocumentList.filter((item) => item.status === "draft")) {
      expect(legalMetadata(document).robots).toEqual({ index: false, follow: false });
    }
  });
});

describe("LegalText", () => {
  it("highlights [placeholders]", () => {
    render(
      <p>
        <LegalText text="Registered as [DPC registration number] in Ghana." />
      </p>,
    );
    const mark = screen.getByText("[DPC registration number]");
    expect(mark.tagName).toBe("MARK");
    expect(mark.parentElement).toHaveTextContent(
      "Registered as [DPC registration number] in Ghana.",
    );
  });
});
