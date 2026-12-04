import { env } from "@/config/env";

/**
 * Each school has its own address: <slug>.<NEXT_PUBLIC_TENANT_ROOT_DOMAIN>,
 * e.g. northbridge.schools.example.com. These helpers turn whatever a person types
 * ("https://Northbridge.example.com/login", "northbridge") into that slug.
 */

export const tenantRootDomain = env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN.toLowerCase();

/** Lowercase letters, digits and hyphens; 2–40 characters; no leading or trailing hyphen. */
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/;

/**
 * Subdomains that can never belong to a school.
 * TODO(backend): keep in sync with the reserved list in Django's tenant model.
 */
const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "www",
  "admin",
  "api",
  "app",
  "console",
  "mail",
  "news",
  "status",
  "support",
  "help",
]);

export function isSchoolSlug(value: string): boolean {
  return SLUG_PATTERN.test(value) && !RESERVED_SLUGS.has(value);
}

/**
 * Returns the school slug if the input looks like a school address, otherwise null
 * (null usually means the person typed a school *name* — search for it instead).
 */
export function normalizeSchoolAddress(
  input: string,
  rootDomain: string = tenantRootDomain,
): string | null {
  let value = input.trim().toLowerCase();
  if (!value || /\s/.test(value)) return null;

  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); // protocol
  value = value.split(/[/?#]/, 1)[0] ?? ""; // path, query, hash

  const root = rootDomain.toLowerCase();
  if (value.endsWith(`.${root}`)) {
    value = value.slice(0, -(root.length + 1));
  } else {
    value = value.replace(/:\d+$/, ""); // port on another host
    if (value.includes(".")) value = value.split(".", 1)[0] ?? ""; // first label
  }

  return isSchoolSlug(value) ? value : null;
}

/** "northbridge" → "northbridge.schools.example.com" (for display). */
export function schoolHost(slug: string, rootDomain: string = tenantRootDomain): string {
  return `${slug}.${rootDomain}`;
}

/** Full URL on a school's own address, using the site's protocol (http locally). */
export function schoolUrl(slug: string, path = "/"): string {
  const { protocol } = new URL(env.NEXT_PUBLIC_SITE_URL);
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${protocol}//${schoolHost(slug)}${suffix}`;
}
