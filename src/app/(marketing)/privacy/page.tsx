import { LegalDocumentView } from "@/features/legal/components/legal-document";
import { privacyNotice } from "@/features/legal/content/privacy";
import { legalMetadata } from "@/features/legal/metadata";

export const metadata = legalMetadata(privacyNotice);

export default function PrivacyPage() {
  return <LegalDocumentView document={privacyNotice} />;
}
