/** Photos: what needs no React (tested in photos.test.ts). */

export const PHOTO_ACCEPT = "image/jpeg,image/png";
const MAX_MB = 5;

/** Whether a chosen file can be sent (the API checks again). */
export function photoProblem(file: { type: string; size: number }): string | null {
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Choose a JPEG or PNG photo.";
  if (file.size > MAX_MB * 1024 * 1024) return `Photos can be up to ${MAX_MB} MB.`;
  return null;
}
