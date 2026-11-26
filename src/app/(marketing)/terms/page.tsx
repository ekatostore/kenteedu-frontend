import { LegalDocumentView } from "@/features/legal/components/legal-document";
import { termsOfService } from "@/features/legal/content/terms";
import { legalMetadata } from "@/features/legal/metadata";

export const metadata = legalMetadata(termsOfService);

export default function TermsPage() {
  return <LegalDocumentView document={termsOfService} />;
}
