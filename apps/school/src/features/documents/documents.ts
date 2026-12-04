/** Documents: what the pages share that needs no React (tested in documents.test.ts). */

export const AUDIENCES = [
  { value: "staff", label: "Staff" },
  { value: "parents", label: "Parents" },
  { value: "students", label: "Students" },
  { value: "everyone", label: "Everyone" },
] as const;

/** What the API takes: checked here first so a wrong file fails before uploading. */
export const ACCEPT = ".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.pptx,application/pdf,image/png,image/jpeg";

const ENDINGS = [".pdf", ".png", ".jpg", ".jpeg", ".docx", ".xlsx", ".pptx"];

export function checkFile(file: { name: string; size: number }, maxMb: number): string | null {
  const name = file.name.toLowerCase();
  if (!ENDINGS.some((ending) => name.endsWith(ending))) {
    return "Upload a PDF, a photo (PNG or JPEG) or a Word, Excel or PowerPoint file.";
  }
  if (file.size > maxMb * 1024 * 1024) return `Files can be up to ${maxMb} MB.`;
  return null;
}

/** "birth-cert.pdf" → "birth-cert" (the API does the same when no title is given). */
export function titleFrom(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return (dot > 0 ? filename.slice(0, dot) : filename).slice(0, 150);
}

/** 2_400_000 → "2.3 MB", 48_000 → "47 KB" */
export function sizeText(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Days from today (YYYY-MM-DD) to a date: negative once it's passed. */
export function daysUntil(day: string, today: string): number {
  const ms = Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function expiryBadge(
  expiresOn: string | null,
  today: string,
): { label: string; tone: "danger" | "warning" | "neutral" } | null {
  if (!expiresOn) return null;
  const days = daysUntil(expiresOn, today);
  if (days < 0) return { label: "Expired", tone: "danger" };
  if (days === 0) return { label: "Expires today", tone: "danger" };
  if (days <= 30)
    return { label: `Expires in ${days} day${days === 1 ? "" : "s"}`, tone: "warning" };
  return null;
}
