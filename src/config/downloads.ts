/**
 * Files in public/downloads, built by scripts/downloads/generate_downloads.py.
 * After regenerating, update `bytes` with the sizes the script prints (a unit test checks them).
 */
export const downloads = {
  reportCard: {
    href: "/downloads/sample-report-card.pdf",
    fileName: "sample-report-card.pdf",
    format: "PDF",
    bytes: 49_759,
    preview: { src: "/downloads/sample-report-card-preview.png", width: 497, height: 702 },
  },
  importTemplate: {
    href: "/downloads/student-import-template.xlsx",
    fileName: "student-import-template.xlsx",
    format: "Excel",
    bytes: 22_021,
  },
} as const;

/** 49_759 → "49 KB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
