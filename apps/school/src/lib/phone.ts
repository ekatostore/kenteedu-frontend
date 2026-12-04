/**
 * Links for the Call and WhatsApp buttons (02/12). Ghana numbers arrive as the school typed
 * them ("024 813 5520", "+233 24 813 5520", "233248135520").
 */

/** "+233248135520", or null when there aren't enough digits to dial. */
export function internationalGhana(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  let national: string;
  if (digits.startsWith("233")) national = digits.slice(3);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else national = digits;
  if (national.startsWith("0")) national = national.slice(1);
  return national.length === 9 ? `+233${national}` : null;
}

export function telHref(phone: string): string | null {
  const number = internationalGhana(phone);
  return number ? `tel:${number}` : null;
}

/** wa.me wants the number without "+" or spaces. */
export function whatsappHref(phone: string, message?: string): string | null {
  const number = internationalGhana(phone);
  if (!number) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number.slice(1)}${text}`;
}

/** The API's rule: a Ghana number whose first digit after the 0 is 2–5 (mobile or fixed line). */
export function isGhanaPhone(phone: string): boolean {
  const number = internationalGhana(phone);
  return number !== null && /^\+233[2-5]/.test(number);
}
