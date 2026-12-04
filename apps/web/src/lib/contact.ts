import { toE164GhanaPhone } from "./ghana";

/** "[Phone number]" and similar — values in siteConfig still waiting for real details. */
export function isPlaceholder(value: string): boolean {
  return /^\[.*\]$/.test(value.trim());
}

/** tel: link for a Ghana number, or null while it is a placeholder or invalid. */
export function phoneHref(phone: string): string | null {
  if (isPlaceholder(phone)) return null;
  const e164 = toE164GhanaPhone(phone);
  return e164 ? `tel:${e164}` : null;
}

/** wa.me link (digits only, no +), or null while it is a placeholder or invalid. */
export function whatsappHref(phone: string, message?: string): string | null {
  if (isPlaceholder(phone)) return null;
  const e164 = toE164GhanaPhone(phone);
  if (!e164) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${e164.slice(1)}${text}`;
}

export function mailtoHref(email: string, subject?: string): string | null {
  if (isPlaceholder(email) || !email.includes("@")) return null;
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
}
