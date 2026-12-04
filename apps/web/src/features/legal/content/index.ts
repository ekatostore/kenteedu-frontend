import type { LegalDocument, LegalSlug } from "../types";
import { dataProcessingTerms } from "./data-processing";
import { privacyNotice } from "./privacy";
import { termsOfService } from "./terms";

export const legalDocuments: Readonly<Record<LegalSlug, LegalDocument>> = {
  terms: termsOfService,
  privacy: privacyNotice,
  "data-processing": dataProcessingTerms,
};

export const legalDocumentList: readonly LegalDocument[] = Object.values(legalDocuments);
