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

export function whatsappHref(phone: string, message?: string): string | null {
  const number = internationalGhana(phone);
  if (!number) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number.slice(1)}${text}`;
}

export function isGhanaPhone(phone: string): boolean {
  const number = internationalGhana(phone);
  return number !== null && /^\+233[2-5]/.test(number);
}
