/**
 * Addresses the app sends the browser to (security review, 3 Dec 2026). An address that
 * arrives in data is only followed when it's somewhere we expect, so a wrong or tampered
 * value can't walk someone to another site.
 */

/** Paystack's own checkout pages (card details and Mobile Money approval happen there). */
const CHECKOUT_HOSTS = ["paystack.com", "paystack.co"];

function parse(value: string, base: string): URL | null {
  try {
    return new URL(value, base);
  } catch {
    return null;
  }
}

/**
 * Where to send someone to pay: Paystack over https, or a page of this app (the local
 * stand-in gateway returns one). Anything else gives null.
 */
export function checkoutUrl(value: string | null | undefined, origin: string): string | null {
  if (!value) return null;
  const url = parse(value, origin);
  if (!url) return null;
  if (url.origin === origin) return url.toString();
  const host = url.hostname.toLowerCase();
  const paystack = CHECKOUT_HOSTS.some((known) => host === known || host.endsWith(`.${known}`));
  return url.protocol === "https:" && paystack ? url.toString() : null;
}

/** A link to show as a link: only http(s) addresses (never javascript:, data:…). */
export function webLink(value: string | null | undefined): string | null {
  if (!value) return null;
  const url = parse(value, "https://invalid.example");
  return url && /^https?:$/.test(url.protocol) && /^https?:\/\//i.test(value) ? value : null;
}
