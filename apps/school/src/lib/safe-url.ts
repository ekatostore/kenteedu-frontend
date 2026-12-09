const CHECKOUT_HOSTS = ["paystack.com", "paystack.co"];

function parse(value: string, base: string): URL | null {
  try {
    return new URL(value, base);
  } catch {
    return null;
  }
}

export function checkoutUrl(value: string | null | undefined, origin: string): string | null {
  if (!value) return null;
  const url = parse(value, origin);
  if (!url) return null;
  if (url.origin === origin) return url.toString();
  const host = url.hostname.toLowerCase();
  const paystack = CHECKOUT_HOSTS.some((known) => host === known || host.endsWith(`.${known}`));
  return url.protocol === "https:" && paystack ? url.toString() : null;
}

export function webLink(value: string | null | undefined): string | null {
  if (!value) return null;
  const url = parse(value, "https://invalid.example");
  return url && /^https?:$/.test(url.protocol) && /^https?:\/\//i.test(value) ? value : null;
}
