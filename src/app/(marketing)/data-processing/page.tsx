import { LegalDocumentView } from "@/features/legal/components/legal-document";
import { dataProcessingTerms } from "@/features/legal/content/data-processing";
import { legalMetadata } from "@/features/legal/metadata";

export const metadata = legalMetadata(dataProcessingTerms);

export default function DataProcessingPage() {
  return <LegalDocumentView document={dataProcessingTerms} />;
}
